const { GetItemCommand, PutItemCommand, DeleteItemCommand } = require("@aws-sdk/client-dynamodb");
const { PutEventsCommand } = require("@aws-sdk/client-eventbridge");
const { marshall, unmarshall } = require("@aws-sdk/util-dynamodb");
const { ddbClient } = require("../ddbClient");
const { ebClient } = require("../ebClient");

const TABLE = process.env.DYNAMODB_TABLE;

const HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
};

exports.handler = async (event) => {
    console.log("request:", JSON.stringify(event, undefined, 2));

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

async function createBasket(event) {
    const requestBody = JSON.parse(event.body);
    await ddbClient.send(new PutItemCommand({
        TableName: TABLE,
        Item: marshall(requestBody || {}),
    }));
    return requestBody; 
};

async function deleteBasket(userName) {
    return ddbClient.send(new DeleteItemCommand({
        TableName: TABLE,
        Key: marshall({userName}),
    }));
};

async function checkoutBasket(event) {
    const checkoutRequest = JSON.parse(event.body);

    if(!checkoutRequest || !checkoutRequest.userName){
        throw new Error(`userName should exist in checkoutRequest: "${JSON.stringify(checkoutRequest)}"`);
    }

    // 1. CARRINHO DO USUÁRIO
    const basket = await getBasket(checkoutRequest.userName);

    // 2. TOTAL + ITENS DENTRO DO PAYLOAD DO EVENTO
    const checkoutPayload = prepareOrderPayload(checkoutRequest, basket);

    // 3. PUBLICA O EVENTO CHECKOUTBASKET NO BARRAMENTO
    const published = await publishCheckoutBasketEvent(checkoutPayload);

    // 4. ESVAZIA O CARRINHO
    await deleteBasket(checkoutRequest.userName);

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