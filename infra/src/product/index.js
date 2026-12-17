const { GetItemCommand, ScanCommand } = require("@aws-sdk/client-dynamodb");
const { ddbClient } = require("../ddbClient");
const { marshall, unmarshall } = require("@aws-sdk/util-dynamodb");

const TABLE = process.env.DYNAMODB_TABLE_NAME;

const HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
};

exports.handler = async (event) => {
    console.log("request:", JSON.stringify(event, undefined, 2));

    try{
        let body;

        switch (event.httpMethod) {
            case "GET":
                if(event.queryStringParameters && event.queryStringParameters.categoria){
                    body = await getProductsByCategoria(event.
                    queryStringParameters.categoria);

                } else if(event.pathParameters && event.pathParameters.id){
                    body = await getProductById(event.pathParameters.id);
                } else {
                    body = await getAllProducts();
                }
                break;
            default:
                throw new Error(`Unsupported route: "${event.httpMethod}"`);
        }
        return {
            statusCode: 200,
            headers: HEADERS,
            body: JSON.stringify({message: `Sucessfully finished operation: "${event.httpMethod}"`, body}),
        };
    }catch (err) {
        console.error(err);
        return {
            statusCode: 500,
            headers: HEADERS,
            body: JSON.stringify({message: "Failed to perform operation."}),
        };
    }
};

// FUNÇÕES PARA OBTER OS PRODUTOS
async function getProductsByCategoria(categoria) {
    const { Items } = await ddbClient.send(new ScanCommand({
        TableName: TABLE,
        FilterExpression: "contains (categoria, :categoria)",
        ExpressionAttributeValues: { ":categoria": { S: categoria } },
    }));
    return Items ? Items.map((item) => unmarshall(item)) : [];
};

async function getProductById(productId) {
    const { Item } = await ddbClient.send(new GetItemCommand({
        TableName: TABLE,
        Key: marshall({ id: productId }),
    }));
    return Item ? unmarshall(Item) : {};
};

async function getAllProducts() {
    const { Items } = await ddbClient.send(new ScanCommand({ TableName: TABLE }));
    return Items ? Items.map((item) => unmarshall(item)) : [];
};


