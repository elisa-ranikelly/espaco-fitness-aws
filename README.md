# Espaço Fitness · Loja headless serverless na AWS

Loja online de moda fitness com **front-end em React** e **back-end serverless orientado a eventos na AWS**, com toda a infraestrutura definida como código em **AWS CDK (TypeScript)**.

**Loja publicada:** https://d38rfawutmimgp.cloudfront.net

**Repositório:** https://github.com/elisa-ranikelly/espaco-fitness-aws

---

## Arquitetura

![Arquitetura da solução](docs/Estrutura-EspacoFitness-AWS.drawio.png)

A loja é *headless*: o front-end (React) é independente e conversa com o back-end apenas por APIs.

| Componente | Função |
|---|---|
| **CloudFront + S3 (privado)** | Entregam o site React por HTTPS. O bucket não é público: só o CloudFront consegue lê-lo |
| **API Gateway · Product Service** | Expõe as rotas de leitura do catálogo |
| **Lambda `product`** | Lê os produtos no DynamoDB |
| **API Gateway · Basket Service** | Expõe as rotas do carrinho e do checkout |
| **Lambda `basket`** | Salva o carrinho, calcula o total e publica o evento de checkout |
| **EventBridge** | Barramento `EspacoFitnessEventBus` com a regra `CheckoutBasketRule`, que entrega o evento na fila |
| **SQS `OrderQueue` + DLQ** | Guarda os eventos até serem processados. Após 3 falhas, a mensagem vai para a fila de erros (DLQ) |
| **Lambda `ordering`** | Acionada pela fila: lê o evento e grava o pedido |
| **DynamoDB** | Três tabelas, uma por serviço: `espacofitness-product`, `espacofitness-basket` e `espacofitness-order` |
| **AWS CDK** | Cria e atualiza todos os recursos acima |

## Fluxo de uma compra

1. O navegador abre o site (CloudFront → S3).
2. O front lista os produtos pela API de produtos (`GET /product`).
3. Ao finalizar a compra, o front salva o carrinho (`POST /basket`).
4. Em seguida, chama `POST /basket/checkout`.
5. A Lambda `basket` lê o carrinho, calcula o total e **publica o evento `CheckoutBasket` no EventBridge**. Depois esvazia o carrinho e responde ao cliente imediatamente.
6. A regra `CheckoutBasketRule` entrega o evento na fila SQS.
7. A fila aciona a Lambda `ordering`.
8. A Lambda `ordering` grava o pedido na tabela `espacofitness-order`.

Os passos 1 a 5 são **síncronos**: o cliente espera a resposta. Os passos 6 a 8 são **assíncronos**: acontecem em segundo plano, sem o cliente esperar. Esse desacoplamento é o que caracteriza a arquitetura orientada a eventos. Se a Lambda `ordering` falhar, a fila tenta de novo (até 3 vezes) e, depois disso, guarda a mensagem na DLQ por 14 dias, sem perdê-la.

## Tecnologias

- **Front-end:** React, Vite, React Router
- **Infraestrutura como código:** AWS CDK (TypeScript)
- **Back-end:** AWS Lambda (Node.js 22), Amazon API Gateway (REST), Amazon DynamoDB, Amazon EventBridge, Amazon SQS
- **Hospedagem do front:** Amazon S3 e Amazon CloudFront

## Estrutura do repositório

```
espaco-fitness-aws/
├── frontend/          Aplicação React (Vite)
├── infra/             Projeto AWS CDK
│   ├── bin/           Ponto de entrada do CDK
│   ├── lib/           Recursos da AWS (banco, funções, APIs, eventos, fila, front)
│   ├── src/           Código das funções Lambda (product, basket, ordering)
│   └── scripts/       Script de carga dos produtos no DynamoDB (seed.js)
└── docs/              Diagrama de arquitetura
```

## API

**Product Service** (somente leitura)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/product` | Lista todos os produtos |
| GET | `/product?categoria={categoria}` | Lista os produtos de uma categoria |
| GET | `/product/{id}` | Busca um produto pelo id |

**Basket Service**

| Método | Rota | Descrição |
|---|---|---|
| POST | `/basket` | Salva (ou substitui) o carrinho de um usuário |
| GET | `/basket/{userName}` | Lê o carrinho |
| DELETE | `/basket/{userName}` | Apaga o carrinho |
| POST | `/basket/checkout` | Finaliza a compra e publica o evento `CheckoutBasket` |

## Como implantar

### Pré-requisitos

- Node.js 22 ou superior
- AWS CLI v2, configurada com credenciais de uma conta AWS (por exemplo, `aws configure` ou `aws configure sso`)
- AWS CDK: `npm install -g aws-cdk`
- Permissão na conta para criar S3, CloudFront, Lambda, API Gateway, DynamoDB, EventBridge, SQS e papéis IAM

> Se você usa um perfil nomeado, defina-o antes dos comandos: `export AWS_PROFILE=meu-perfil` (Linux e Mac) ou `set AWS_PROFILE=meu-perfil` (Windows). Com SSO, faça `aws sso login --profile meu-perfil` quando a sessão expirar.

### Passo a passo

**1. Clone e instale as dependências**

```bash
git clone https://github.com/elisa-ranikelly/espaco-fitness-aws.git
cd espaco-fitness-aws

cd frontend && npm install && cd ..
cd infra && npm install && cd ..
```

**2. Prepare a conta para o CDK** (uma vez por conta e região)

```bash
cd infra
cdk bootstrap
```

**3. Gere um primeiro build do front-end.** O `cdk deploy` envia a pasta `frontend/dist` para o S3, então ela precisa existir.

```bash
cd ../frontend
npm run build
```

**4. Primeiro deploy**

```bash
cd ../infra
cdk deploy
```

Ao final, o CDK mostra os **Outputs**. Anote os que terminam em `ProductApiUrl`, `BasketApiUrl` e `SiteUrl`.

**5. Configure o front-end com os endereços das APIs.** Copie `frontend/.env.example` para `frontend/.env.local` e preencha, **sem barra no final**:

```
VITE_PRODUCT_API_URL=https://SEU-CODIGO.execute-api.us-east-1.amazonaws.com/prod
VITE_BASKET_API_URL=https://SEU-CODIGO.execute-api.us-east-1.amazonaws.com/prod
```

(cada API tem o seu próprio endereço, vindo do Output correspondente).

**6. Carregue os produtos no banco** (uma vez). O script lê `frontend/public/products.json`.

```bash
cd infra
set DYNAMODB_TABLE=espacofitness-product
node scripts/seed.js
```

**7. Gere o build final e publique de novo**, agora com os endereços das APIs embutidos no site:

```bash
cd ../frontend
npm run build
cd ../infra
cdk deploy
```

**8. Abra o `SiteUrl`** no navegador.

### Rodar o front-end localmente

Com o `.env.local` configurado:

```bash
cd frontend
npm run dev
```

Abra http://localhost:5173/. O front local usa o back-end publicado na AWS.

### Remover tudo

```bash
cd infra
cdk destroy
```

As tabelas e o bucket foram configurados para serem apagados junto com a stack.

## Decisões de arquitetura

- **API de produtos somente leitura.** A API expõe apenas rotas `GET`, e a função tem permissão apenas de leitura na tabela. A loja não tem painel administrativo, e a API é pública e sem login: rotas de escrita permitiriam que qualquer pessoa alterasse preços ou apagasse o catálogo. Os produtos são carregados no banco uma vez, pelo script `infra/scripts/seed.js`.

