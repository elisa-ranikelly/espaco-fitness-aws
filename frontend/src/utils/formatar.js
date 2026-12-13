export function formatarPreco(valor){
    return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function urlImagem(caminho){
    return `${import.meta.env.BASE_URL}${caminho.replace(/^\//, "")}`;
}