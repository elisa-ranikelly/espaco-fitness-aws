import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

//ENDEREÇO DO SITE, CAMINHO DA PASTA, LÊ OS PRODUCTS.JSON
const SITE = process.env.SITE_URL || "https://d38rfawutmimgp.cloudfront.net";
const pub = new URL("../public/", import.meta.url);
const { produtos } = JSON.parse(readFileSync(new URL("products.json", pub), "utf8"));

//CONSTANTES PARA MELHORAR O HTML
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const nome = (p) => (p.titulo.includes(p.cor) ? p.titulo : `${p.titulo} ${p.cor}`);
const preco = (p) => p.preco.toFixed(2).replace(".", ",");
const url = (p) => `${SITE}/produtos/${p.id}.html`;

//PROCURA CARACTÉRISTICAS ESCRITAS NA DESCRIÇÃO DOS PRODUTOS
function ficha(p){
    const d = p.descricao;
    const gramatura = d.match(/gramatura (\d+)/i);
    return [
        /poliamida/i.test(d) && ["Material", "Poliamida"],
        gramatura && ["Gramatura", gramatura[1]],
        /alta compressão/i.test(d) && ["Compressão", "Alta"],
        /zero transparência/i.test(d) && ["Transparência", "Zero"],
    ].filter(Boolean).map(([name, value]) => ({ "@type": "PropertyValue", name, value }));
}


//ESTRUTURA/MOLDE DO HTML
const pagina = (titulo, desc, canonical, ld, corpo) => `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head><body>${corpo}</body></html>`;

mkdirSync(new URL("produtos/", pub), { recursive: true });

//CRIAÇÃO DO JSONLD
for(const p of produtos){
    const emEstoque = Object.values(p.quantidade).some((q) => q>0);
    const jsonLD = {
        "@context": "https://schema.org", "@type": "Product",
        sku: String(p.id), name: nome(p), description: p.descricao,
        category: p.categoria, color: p.cor, size: p.tamanhos,
        image: SITE + p.imagem,
        brand: { "@type": "Brand", name: "Espaço Fitness" },
        additionalProperty: ficha(p),
        offers: {
            "@type": "Offer", url: url(p), price: p.preco.toFixed(2), priceCurrency: "BRL",
            availability: `https://schema.org/${emEstoque ? "InStock" : "OutOfStock"}`,
            itemCondition: "https://schema.org/NewCondition",
        },
    };
    //GRAVA A PÁGINA DO PRODUTO
    writeFileSync(new URL(`produtos/${p.id}.html`, pub), pagina(
    `${nome(p)} | Espaço Fitness`, p.descricao, url(p), jsonLD,
    `<main><h1>${esc(nome(p))}</h1>
    <img src="${p.imagem}" alt="${esc(nome(p))}" width="400">
    <p>${esc(p.descricao)}</p>
    <ul><li>Preço: R$ ${preco(p)}</li><li>Cor: ${esc(p.cor)}</li>
    <li>Categoria: ${esc(p.categoria)}</li><li>Tamanhos: ${p.tamanhos.join(", ")}</li></ul>
    <p><a href="/detalhes-produto/${p.id}">Comprar na loja</a> | <a href="/catalogo.html">Ver catálogo</a></p></main>`
    ));
}

//PÁGINA COM A LISTA DE TODOS OS PRODUTOS
writeFileSync(new URL("catalogo.html", pub), pagina(
  "Catálogo de moda fitness feminina | Espaço Fitness",
  "Conjuntos, macacões, macaquinhos e regatas fitness.",
  `${SITE}/catalogo.html`,
  { "@context": "https://schema.org", "@type": "ItemList",
    itemListElement: produtos.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: url(p) })) },
  `<main><h1>Catálogo Espaço Fitness</h1><ul>${produtos.map((p) =>
    `<li><a href="/produtos/${p.id}.html">${esc(nome(p))}</a>: R$ ${preco(p)}</li>`).join("")}</ul></main>`
));

//RESUMO DA LOJA EM TEXTO, PENSADO PARA AS IAS
writeFileSync(new URL("llms.txt", pub), `# Espaço Fitness
> Loja online de moda fitness feminina. Preços em reais (BRL).

## Produtos
${produtos.map((p) => `- [${nome(p)}](${url(p)}): R$ ${preco(p)}. ${p.descricao}`).join("\n")}`);

//LIBERA A VISITA DOS ROBÔS
const robosIA = ["OAI-SearchBot", "GPTBot", "ChatGPT-User", "Claude-SearchBot",
    "ClaudeBot", "Claude-User", "PerplexityBot", "Google-Extended"];

writeFileSync(new URL("robots.txt", pub),
    `User-agent: *\nAllow: /\n\n` +
    robosIA.map((r) => `User-agent: ${r}\nAllow: /\n`).join("\n") +
    `\nSitemap: ${SITE}/sitemap.xml\n`);

//LISTA OS ENDEREÇOS DAS PÁGINAS
writeFileSync(new URL("sitemap.xml", pub), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[`${SITE}/`, `${SITE}/catalogo.html`, ...produtos.map(url)].map((u) => `<url><loc>${u}</loc></url>`).join("\n")}
</urlset>`);

console.log(`GEO gerado para ${produtos.length} produtos.`);