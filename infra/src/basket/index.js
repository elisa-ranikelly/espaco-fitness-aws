const { GetItemCommand, PutItemCommand, DeleteItemCommand } = require("@aws-sdk/client-dynamodb");
const { PutEventsCommand } = require("@aws-sdk/client-eventbridge");
const { marshall, unmarshall } = require("@aws-sdk/util-dynamodb");
const { ddbClient } = require("../ddbClient");
const { ebClient } = require("../ebClient");
const { randomUUID } = require("node:crypto");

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
    //NÃO REGISTRA O EVENTO INTEIRO: ELE CONTÉM O TOKEN DE LOGIN
    console.log("request:", event.httpMethod, event.path);

    //QUEM ESTÁ LOGADO: VEM DO TOKEN VALIDADO PELO API GATEWAY, NÃO DO NAVEGADOR
    const userName = event.requestContext?.authorizer?.claims?.sub;
    if(!userName){
        return resposta(event, 401, { message: "Não autorizado." });
    }

    try{
        let body;

        switch (event.httpMethod){
            case "GET":
                // GET /basket/{userName} (O {userName} DA URL É IGNORADO)
                body = await getBasket(userName);
                break;
            case "POST":
                if(event.path === "/basket/checkout"){
                    // POST /basket/checkout
                    body = await checkoutBasket(userName);
                }else{
                    // POST /basket
                    body = await createBasket(event, userName);
                }
                break;
            case "DELETE":
                // DELETE /basket/{userName}
                body = await deleteBasket(userName);
                break;
            default:
                throw new ErroDeRequisicao(`Unsupported route: "${event.httpMethod}"`);
        }

        return resposta(event, 200, { message: `Successfully finished operation: "${event.httpMethod}"`, body });
    }catch (err){
        console.error(err);
        if(err instanceof ErroDeRequisicao){
            return resposta(event, 400, { message: err.message });
        }
        return resposta(event, 500, { message: "Failed to perform operation." });
    }
};

async function getBasket(userName) {
    const {Item} = await ddbClient.send(new GetItemCommand({
        TableName: TABLE,
        Key: marshall({userName}),
    }));
    return Item ? unmarshall(Item): {};
};

//GRAVA O CARRINHO: O DONO VEM DO TOKEN E O PREÇO VEM DO CATÁLOGO
async function createBasket(event, userName) {
    let requestBody;
    try{
        requestBody = JSON.parse(event.body || "{}");
    }catch{
        throw new ErroDeRequisicao("Corpo inválido.");
    }

    const items = await precificar(requestBody?.items);
    await ddbClient.send(new PutItemCommand({
        TableName: TABLE,
        Item: marshall({ userName, items }, { removeUndefinedValues: true }),
    }));
    return { userName, items };
};

//CONFERE CADA ITEM E TROCA TÍTULO E PREÇO PELOS VALORES REAIS DA TABELA DE PRODUTOS
async function precificar(itens) {
    if(!Array.isArray(itens) || itens.length === 0 || itens.length > MAX_ITENS){
        throw new ErroDeRequisicao("Carrinho inválido.");
    }

    //JUNTA LINHAS REPETIDAS (MESMO PRODUTO E TAMANHO) ANTES DE VALIDAR
    const linhas = new Map();
    for(const item of itens){
        const quantidade = Number(item?.quantidade);
        if(!item?.id || !item?.tamanho || !Number.isInteger(quantidade) || quantidade < 1){
            throw new ErroDeRequisicao("Item inválido.");
        }
        const chave = `${item.id}#${item.tamanho}`;
        const total = (linhas.get(chave)?.quantidade ?? 0) + quantidade;
        if(total > MAX_QUANTIDADE){
            throw new ErroDeRequisicao("Quantidade inválida.");
        }
        linhas.set(chave, { id: String(item.id), tamanho: item.tamanho, quantidade: total });
    }

    return Promise.all([...linhas.values()].map(async (item) => {
        const { quantidade } = item;

        const { Item } = await ddbClient.send(new GetItemCommand({
            TableName: PRODUCT_TABLE,
            Key: marshall({ id: item.id }),
        }));
        if(!Item) throw new ErroDeRequisicao("Produto inexistente.");

        const produto = unmarshall(Item);
        if(!Array.isArray(produto.tamanhos) || !produto.tamanhos.includes(item.tamanho)){
            throw new ErroDeRequisicao("Tamanho indisponível.");
        }
        if((produto.quantidade?.[item.tamanho] ?? 0) < quantidade){
            throw new ErroDeRequisicao("Estoque insuficiente.");
        }
        //SEM PREÇO VÁLIDO NO CATÁLOGO NÃO HÁ COMO VENDER (ERRO NOSSO, VIRA 500 COM O MOTIVO NO LOG)
        if(typeof produto.preco !== "number"){
            throw new Error(`Produto ${produto.id} sem preço válido no catálogo.`);
        }

        return {
            id: produto.id,
            titulo: produto.titulo ?? "",
            cor: produto.cor ?? "",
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

//FINALIZA A COMPRA COM O CARRINHO QUE ESTÁ NO SERVIDOR (JÁ COM OS PREÇOS REAIS)
async function checkoutBasket(userName) {
    // 1. CARRINHO DO USUÁRIO LOGADO
    const basket = await getBasket(userName);
    if(!basket.items || basket.items.length === 0){
        throw new ErroDeRequisicao("Carrinho vazio.");
    }

    // 2. TOTAL + ITENS DENTRO DO PAYLOAD DO EVENTO (SÓ DADOS DO SERVIDOR)
    const totalPrice = Number(basket.items.reduce((soma, i) => soma + i.preco * i.quantidade, 0).toFixed(2));
    const checkoutPayload = {
        pedidoId: randomUUID(),
        orderDate: new Date().toISOString(),
        userName,
        items: basket.items,
        totalPrice,
    };

    // 3. PUBLICA O EVENTO CHECKOUTBASKET NO BARRAMENTO
    const published = await publishCheckoutBasketEvent(checkoutPayload);

    // 4. ESVAZIA O CARRINHO
    await deleteBasket(userName);

    return {checkoutPayload, published};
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