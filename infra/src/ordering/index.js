/*const { PutItemCommand } = require("@aws-sdk/client-dynamodb");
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
}*/
const { PutItemCommand, TransactWriteItemsCommand } = require("@aws-sdk/client-dynamodb");
const { marshall } = require("@aws-sdk/util-dynamodb");
const { ddbClient } = require("../ddbClient");

const TABLE = process.env.DYNAMODB_TABLE;
const PRODUCT_TABLE = process.env.PRODUCT_TABLE;

// ESTA FUNÇÃO É ACIONADA PELA FILA
exports.handler = async (event) => {
    for (const record of event.Records) {
        // BODY = O EVENTO DO EVENTBRIDGE INTEIRO
        await processarPedido(JSON.parse(record.body).detail);
    }
};

// GRAVA O PEDIDO SÓ UMA VEZ: SE A MESMA MENSAGEM CHEGAR DE NOVO, A CHAVE JÁ EXISTE
function putPedido(pedido, status) {
    return {
        TableName: TABLE,
        Item: marshall({ ...pedido, status }, { removeUndefinedValues: true }),
        ConditionExpression: "attribute_not_exists(userName)",
    };
}

// UMA ATUALIZAÇÃO POR PRODUTO (A TRANSAÇÃO NÃO ACEITA O MESMO ITEM DUAS VEZES)
function baixasDeEstoque(items) {
    const porProduto = new Map();
    for (const item of items) {
        porProduto.set(item.id, [...(porProduto.get(item.id) ?? []), item]);
    }

    return [...porProduto].map(([id, linhas]) => ({
        Update: {
            TableName: PRODUCT_TABLE,
            Key: marshall({ id }),
            UpdateExpression: "SET " + linhas.map((_, i) => `quantidade.#t${i} = quantidade.#t${i} - :q${i}`).join(", "),
            ConditionExpression: linhas.map((_, i) => `quantidade.#t${i} >= :q${i}`).join(" AND "),
            ExpressionAttributeNames: Object.fromEntries(linhas.map((l, i) => [`#t${i}`, l.tamanho])),
            ExpressionAttributeValues: marshall(Object.fromEntries(linhas.map((l, i) => [`:q${i}`, l.quantidade]))),
        },
    }));
}

async function processarPedido(pedido) {
    const log = (resultado) => console.log(JSON.stringify({ pedidoId: pedido.pedidoId, resultado }));

    try {
        // PEDIDO + ESTOQUE NA MESMA TRANSAÇÃO: OU GRAVA TUDO, OU NADA
        await ddbClient.send(new TransactWriteItemsCommand({
            TransactItems: [{ Put: putPedido(pedido, "CONFIRMADO") }, ...baixasDeEstoque(pedido.items)],
        }));
        log("CONFIRMADO");
    } catch (erro) {
        if (erro.name !== "TransactionCanceledException") throw erro;

        const [doPedido, ...doEstoque] = erro.CancellationReasons ?? [];
        if (doPedido?.Code === "ConditionalCheckFailed") return log("DUPLICADO_IGNORADO");
        // OUTROS MOTIVOS (CONFLITO, LIMITE) VOLTAM PARA A FILA E SÃO TENTADOS DE NOVO
        if (!doEstoque.some((r) => r.Code === "ConditionalCheckFailed")) throw erro;

        try {
            await ddbClient.send(new PutItemCommand(putPedido(pedido, "SEM_ESTOQUE")));
            log("SEM_ESTOQUE");
        } catch (e) {
            if (e.name !== "ConditionalCheckFailedException") throw e;
            log("DUPLICADO_IGNORADO");
        }
    }
}