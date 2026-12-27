const { GetItemCommand, PutItemCommand, DeleteItemCommand } = require("@aws-sdk/client-dynamodb");
const { PutEventsCommand } = require("@aws-sdk/client-eventbridge");
const { marshall, unmarshall } = require("@aws-sdk/util-dynamodb");
const { ddbClient } = require("../ddbClient");
const { ebClient } = require("../ebClient");

const TABLE = process.env.DYNAMODB_TABLE;
const PRODUCT_TABLE = process.env.PRODUCT_TABLE;
const PERMITIDAS = (process.env.ALLOWED_ORIGINS || "").split(",").filter(Boolean);

const MAX_ITENS = 20;
const MAX_QUANTIDADE = 10;

//ERRO CAUSADO POR DADOS INVÁLIDOS DO CLIENTE (VIRA RESPOSTA 400)
class ErroDeRequisicao extends Error {}

//CORS: SÓ DEVOLVE A ORIGEM SE ELA ESTIVER NA LISTA DE PERMITIDAS
function montarHeaders(event){
    const origem = event.headers?.origin || event.headers?.Origin;
    return {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": PERMITIDAS.includes(origem) ? origem : (PERMITIDAS[0] || ""),
        "Vary": "Origin",
    };
}

const resposta = (event, statusCode, corpo) => ({ statusCode, headers: montarHeaders(event), body: JSON.stringify(corpo) });

exports.handler = async (event) => {
    console.log("request:", event.httpMethod, event.path);

    //QUEM ESTÁ LOGADO VEM DO TOKEN VALIDADO PELO API GATEWAY, NÃO DO NAVEGADOR
    const userName = event.requestContext?.authorizer?.claims?.sub;
    if(!userName){
        return resposta(event, 401, {message: "Não autorizado."});
    }

    try{
        let body;

        switch (event.httpMethod){
            case "GET":
                // GET /basket/{userName}
                body = await getBasket(event.pathParameters.userName);
                break;
            case "POST":
                if(event.path === "/basket/checkout"){
                    // POST /basket/checkout
                    body = await checkoutBasket(event);
                }else{
                    // POST /basket
                    body = await createBasket(event);
                }
                break;
            case "DELETE":
                // DELETE /basket/{userName}
                body = await deleteBasket(event.pathParameters.userName);
                break;
            default:
                throw new Error(`Unsupported route: "${event.httpMethod}"`);
        }

        return{
            statusCode: 200,
            headers: HEADERS,
            body: JSON.stringify({ message: `Successfully finished operation: "${event.httpMethod}"`, body }),
        };
    }catch (err){
        console.error(err);
        return{
            statusCode: 500,
            headers: HEADERS,
            body: JSON.stringify({message: "Failed to perform operation."}),
        };
    }
};

async function getBasket(userName) {
    const {Item} = await ddbClient.send(new GetItemCommand({
        TableName: TABLE,
        Key: marshall({userName}),
    }));
    return Item ? unmarshall(Item): {};
};

async function createBasket(event, userName) {
    let requestBody;
    try{
        requestBody = JSON.parse(event.body || "{}");
    }catch{
        throw new ErroDeRequisicao("Corpo inválido.");
    }

    const items = await precificar(requestBody.items);
    await ddbClient.send(new PutItemCommand({
        TableName: TABLE,
        Item: marshall({userName, items}),
    }));
    return {userName, items}; 
};

//CONFERE CADA ITEM E TROCA TÍTULO E PREÇO PELOS VALORES REAIS DA TABELA DE PRODUTOS
async function precificar(itens) {
    if(!Array.isArray(itens) || itens.length === 0 || itens.length > MAX_ITENS){
        throw new ErroDeRequisicao("Carrinho inválido.");
    }

    return Promise.all(itens.map(async (item) => {
        const quantidade = Number(item?.quantidade);
        if(!Number.isInteger(quantidade) || quantidade < 1 || quantidade > MAX_QUANTIDADE){
            throw new ErroDeRequisicao("Quantidade inválida.");
        }

        const { Item } = await ddbClient.send(new GetItemCommand({
            TableName: PRODUCT_TABLE,
            Key: marshall({ id: String(item?.id) }),
        }));
        if(!Item) throw new ErroDeRequisicao("Produto inexistente.");

        const produto = unmarshall(Item);
        if(!Array.isArray(produto.tamanhos) || !produto.tamanhos.includes(item.tamanho)){
            throw new ErroDeRequisicao("Tamanho indisponível.");
        }
        if((produto.quantidade?.[item.tamanho] ?? 0) < quantidade){
            throw new ErroDeRequisicao("Estoque insuficiente.");
        }

        return {
            id: produto.id,
            titulo: produto.titulo,
            cor: produto.cor,
            preco: produto.preco,
            tamanho: item.tamanho,
            quantidade,
        };
    }));
}

async function deleteBasket(userName) {
    return ddbClient.send(new DeleteItemCommand({
        TableName: TABLE,
        Key: marshall({userName}),
    }));
};

async function checkoutBasket(userName) {
    // 1. CARRINHO DO USUÁRIO LOGADO
    const basket = await getBasket(userName);
    if(!basket.items || basket.items.length === 0){
        throw new ErroDeRequisicao("Carrinho vazio.");
    }

    // 2. TOTAL + ITENS DENTRO DO PAYLOAD DO EVENTO (SÓ DADOS DO SERVIDOR)
    const totalPrice = Number(basket.items.reduce((soma, i) => soma + i.preco * i.quantidade, 0).toFixed(2));
    const checkoutPayload = { userName, items: basket.items, totalPrice };

    // 3. PUBLICA O EVENTO CHECKOUTBASKET NO BARRAMENTO
    const published = await publishCheckoutBasketEvent(checkoutPayload);

    // 4. ESVAZIA O CARRINHO
    await deleteBasket(userName);

    return {checkoutPayload, published};
}

function prepareOrderPayload(checkoutRequest, basket){
    if(!basket || !basket.items){
        throw new Error(`basket should exist in items: "${JSON.stringify(basket)}"`);
    }

    const totalPrice = basket.items.reduce((sum, item) => sum + Number(item.preco) * Number(item.quantidade || 1), 0);
    checkoutRequest.totalPrice = totalPrice;
    Object.assign(checkoutRequest, basket);
    return checkoutRequest;
}

async function publishCheckoutBasketEvent(checkoutPayload) {
    const resul = await ebClient.send(new PutEventsCommand({
        Entries: [{
            Source: process.env.EVENT_SOURCE,
            DetailType: process.env.EVENT_DETAILTYPE,
            Detail: JSON.stringify(checkoutPayload),
            EventBusName: process.env.EVENT_BUSNAME,
        }],
    }));

    if(resul.FailedEntryCount > 0){
        throw new Error("Falha ao publicar o evento de checkout.");
    }
    return resul;
}