import { fetchAuthSession } from "aws-amplify/auth";

//CABEÇALHOS DAS CHAMADAS À API DO CARRINHO, O TOKEN DE LOGIN VAI EM "Authorization"
export async function cabecalhosAutenticados(){
    const { tokens } = await fetchAuthSession();
    if(!tokens?.idToken){
        throw new Error("Sessão expirada");
    }
    return {
        "Content-Type": "application/json",
        Authorization: tokens.idToken.toString(),
    };
}