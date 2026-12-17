const fs = require("fs");
const path = require("path");
const { DynamoDBClient, PutItemCommand } = require("@aws-sdk/client-dynamodb");
const { marshall } = require("@aws-sdk/util-dynamodb");

const TABLE = process.env.DYNAMODB_TABLE;

if(!TABLE){
    console.error("Defina a variável DYNAMODB_TABLE com o nome da tabela de produtos.");
    process.exit(1);
};

const arquivo = path.join(__dirname, "..", "..", "frontend", "public", "products.json");
const { produtos } = JSON.parse(fs.readFileSync(arquivo, "utf8"));

const client = new DynamoDBClient();

async function main() {
    console.log(`Gravando ${produtos.length} produtos na tabela "${TABLE}"...`);

    for (const produto of produtos){
        const item = {...produto, id: String(produto.id)};

        await client.send(new PutItemCommand({
            TableName: TABLE,
            Item: marshall(item, { removeUndefinedValues: true}),
        }));
        console.log(`  ok: ${item.id} - ${item.titulo}`);
    }
    console.log("Concluído");
};

main().catch((erro) => {
    console.log("Erro ao carregar os produtos: ", erro);
    process.exit(1);
});