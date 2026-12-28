const { buscar } = require("./busca");
const { conversar } = require("./agente");

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
};

const responder = (statusCode, corpo) => ({statusCode, headers, body: JSON.stringify(corpo)});

exports.handler = async(event) => {
    try{
        let dados;
        try{
            dados = JSON.parse(event.body || "{}");
        }catch{
            return responder(400, {message: "Corpo inválido."});
        }
        const texto = String(dados?.texto || "").trim();

        if(!texto || texto.length > 500){
            return responder(400, {message: "Texto inválido."});
        }

        if(event.path.endsWith("/busca")){
            return responder(200, {produtos: await buscar({consulta: texto})});
        }
        return responder(200, await conversar(texto, Array.isArray(dados.historico) ? dados.historico: []));
    }catch(erro){
        console.error(erro);
        return responder(500, {message: "Erro ao processar."});
    }
};