const { ddbClient } = require('../src/ddbClient');
const { handler } = require('../src/ordering/index');

const pedido = {
  pedidoId: 'p1', orderDate: '2026-01-01T00:00:00.000Z', userName: 'u1', totalPrice: 30,
  items: [{ id: '1', tamanho: 'P', quantidade: 2 }, { id: '1', tamanho: 'M', quantidade: 1 }],
};
const evento = { Records: [{ body: JSON.stringify({ detail: pedido }) }] };
const cancelada = (...codigos: string[]) => Object.assign(new Error('cancelada'), {
  name: 'TransactionCanceledException',
  CancellationReasons: codigos.map((Code) => ({ Code })),
});

let send: any;
beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  send = jest.spyOn(ddbClient, 'send').mockResolvedValue({});
});
afterEach(() => jest.restoreAllMocks());

test('grava o pedido e baixa o estoque na mesma transação', async () => {
  await handler(evento);
  const itens = send.mock.calls[0][0].input.TransactItems;
  expect(itens).toHaveLength(2);
  expect(itens[0].Put.Item.status.S).toBe('CONFIRMADO');
});

test('mensagem repetida é ignorada', async () => {
  send.mockRejectedValueOnce(cancelada('ConditionalCheckFailed', 'None'));
  await handler(evento);
  expect(send).toHaveBeenCalledTimes(1);
});

test('sem estoque, o pedido fica com status SEM_ESTOQUE', async () => {
  send.mockRejectedValueOnce(cancelada('None', 'ConditionalCheckFailed'));
  await handler(evento);
  expect(send.mock.calls[1][0].input.Item.status.S).toBe('SEM_ESTOQUE');
});

test('erro temporário volta para a fila', async () => {
  send.mockRejectedValueOnce(cancelada('None', 'TransactionConflict'));
  await expect(handler(evento)).rejects.toThrow();
});