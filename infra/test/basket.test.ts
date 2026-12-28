const { marshall } = require('@aws-sdk/util-dynamodb');
const { ddbClient } = require('../src/ddbClient');
const { handler } = require('../src/basket/index');

const produto = { id: '1', titulo: 'Top', preco: 10.5, tamanhos: ['P'], quantidade: { P: 10 } };
const enviar = (body: string) => handler({
  httpMethod: 'POST', path: '/basket', body,
  requestContext: { authorizer: { claims: { sub: 'u1' } } },
});
const item = (quantidade: number, extra = {}) => ({ id: 1, tamanho: 'P', quantidade, ...extra });

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(ddbClient, 'send').mockImplementation(async (c: any) =>
    c.input.Key ? { Item: marshall(produto) } : {});
});
afterEach(() => jest.restoreAllMocks());

test('usa o preço do catálogo, não o do navegador', async () => {
  const r = await enviar(JSON.stringify({ items: [item(2, { preco: 0.01 })] }));
  expect(r.statusCode).toBe(200);
  expect(JSON.parse(r.body).body.items[0].preco).toBe(10.5);
});

test.each([
  ['JSON quebrado', '{'],
  ['corpo null', 'null'],
  ['quantidade negativa', JSON.stringify({ items: [item(-1)] })],
  ['linhas repetidas acima do limite', JSON.stringify({ items: [item(6), item(6)] })],
])('responde 400: %s', async (_nome, body) => {
  expect((await enviar(body)).statusCode).toBe(400);
});