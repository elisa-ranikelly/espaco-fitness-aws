// SERVE PARA PARA CONECTAR COM O DYNAMODB
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");

// CRIA UMA INSTÂNCIA DO CLIENTE DO DYNAMODB
const ddbClient = new DynamoDBClient();

module.exports = { ddbClient };