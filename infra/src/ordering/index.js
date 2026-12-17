const { PutItemCommand } = require("@aws-sdk/client-dynamodb");
const { marshall } = require("@aws-sdk/util-dynamodb");
const { ddbClient } = require("../ddbClient");

const TABLE = process.env.DYNAMODB_TABLE;

// ESTA FUNÇÃO É ACIONADA PELA FILA
exports.handler = async (event) => {
    console.log("request:", JSON.stringify(event, undefined, 2));

    for (const record of event.Records) {
        // BODY = O EVENTO DO EVENTBRIDGE INTEIRO
        const checkoutEvent = JSON.parse(record.body);
        await createOrder(checkoutEvent.detail);
    }
};

async function createOrder(checkoutPayload) {
    const orderDate = new Date().toISOString();
    checkoutPayload.orderDate = orderDate;

    await ddbClient.send(new PutItemCommand({
        TableName: TABLE,
        Item: marshall(checkoutPayload || {}, {removeUndefinedValues: true}),
    }));

    console.log(`Order created: "${checkoutPayload.userName}" - ${orderDate}`);
}