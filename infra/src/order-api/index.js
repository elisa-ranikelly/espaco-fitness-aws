const { QueryCommand } = require("@aws-sdk/client-dynamodb");
const { marshall, unmarshall } = require("@aws-sdk/util-dynamodb");
const { ddbClient } = require("../ddbClient");

const TABLE = process.env.DYNAMODB_TABLE;
const PERMITIDAS = (process.env.ALLOWED_ORIGINS || "").split(",").filter(Boolean);

// GET /order: PEDIDOS DO USUÁRIO LOGADO, DO MAIS NOVO PARA O MAIS ANTIGO
exports.handler = async (event) => {
    const origem = event.headers?.origin || event.headers?.Origin;
    const resposta = (statusCode, corpo) => ({
        statusCode,
        headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": PERMITIDAS.includes(origem) ? origem : (PERMITIDAS[0] || ""),
            "Vary": "Origin",
        },
        body: JSON.stringify(corpo),
    });

    const userName = event.requestContext?.authorizer?.claims?.sub;
    if (!userName) return resposta(401, { message: "Não autorizado." });

    try {
        const { Items = [] } = await ddbClient.send(new QueryCommand({
            TableName: TABLE,
            KeyConditionExpression: "userName = :u",
            ExpressionAttributeValues: marshall({ ":u": userName }),
            ScanIndexForward: false,
        }));
        return resposta(200, { body: Items.map((item) => unmarshall(item)) });
    } catch (erro) {
        console.error(erro);
        return resposta(500, { message: "Failed to perform operation." });
    }
};