const { BedrockRuntimeClient, InvokeModelCommand } = require("@aws-sdk/client-bedrock-runtime");
const { produtos } = require("../../../frontend/public/products.json");

const client = new BedrockRuntimeClient({ region: process.env.AWS_REGION || "us-east-1" });

//CORTE DA BUSCA POR SIGNIFICADO (AJUSTÁVEL POR VARIÁVEL DE AMBIENTE)
const SCORE_MINIMO = Number(process.env.SCORE_MINIMO ?? 0.15);     //abaixo disso, considera que não há nada parecido
const SCORE_RELATIVO = Number(process.env.SCORE_RELATIVO ?? 0.6);

//TEXTO QUE REPRESENTA CADA PRODUTO (VIRA EMBEDDING)
const texto = (p) => 
    `${p.titulo}. Categoria: ${p.categoria}. Cor: ${p.cor}. ${p.descricao}`;

async function embedding(inputText){
    const r = await client.send(new InvokeModelCommand({
        modelId: "amazon.titan-embed-text-v2:0",
        contentType: "application/json",
        body: JSON.stringify({inputText, dimensions: 512, normalize: true}),
    }));
    return JSON.parse(new TextDecoder().decode(r.body)).embedding;
};

//GUARDA OS EMBEDDINGS DOS PRODUTOS NA MEMÓRIA, PARA NÃO RECALCULAR A CADA BUSCA
let indice;
function carregarIndice(){
    indice ??= Promise.all(produtos.map(async (p) => ({
        p, v: await embedding(texto(p))
    })))
    .catch((e) => {indice = undefined; throw e; });
    return indice;
};

async function buscar({consulta, categoria, preco_maximo, ordenar, limite = 8}){
    let itens;

    if (process.env.MOCK) {
        //MODO SIMULADO SEM AWS
        const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            const comuns = ["quero", "queria", "sugestoes", "sugestao", "para", "com", "por", "uma", "uns", "umas", "que", "tem", "mostre", "mostra", "gostaria", "preciso", "opcoes", "algum", "alguma"];
        const palavras = norm(consulta)
            .split(/\W+/)
            .filter((w) => w.length > 2 && !comuns.includes(w)) 
            .map((w) => w.replace(/(es|s)$/, ""));               
        itens = produtos.map((p) => ({ p, score: palavras.filter((w) => norm(texto(p)).includes(w)).length })).filter((i) => i.score > 0); 
    }else{
        const [idx, q] = await Promise.all([carregarIndice(), embedding(consulta)]);
        itens = idx.map(({p,v}) => ({p, score: v.reduce((s, x, i) => s + x * q[i], 0) }));
    }

    //FILTROS DE CATEGORIA E PREÇO
    let filtrados = itens.filter(({p}) => (!categoria || p.categoria === categoria) && (!preco_maximo || p.preco <= preco_maximo));

    //CORTE POR SEMELHANÇA
    if (!process.env.MOCK && ordenar !== "menor_preco") {
        const topo = Math.max(0, ...filtrados.map((i) => i.score));
        filtrados = filtrados.filter((i) => topo >= SCORE_MINIMO && i.score >= topo * SCORE_RELATIVO);
    }

    return filtrados
        .sort((a, b) => ordenar === "menor_preco" ? a.p.preco - b.p.preco : b.score - a.score)
        .slice(0, limite)
        .map(({p, score}) => ({id: p.id, titulo: p.titulo, cor: p.cor, categoria: p.categoria, preco: p.preco, tamanhos: p.tamanhos, descricao: p.descricao, imagem: p.imagem, score: Number(score.toFixed(3))}))
}

module.exports = {buscar, client};