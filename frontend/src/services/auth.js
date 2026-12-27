import {signIn, signUp, signOut, confirmSignUp, resendSignUpCode, resetPassword, confirmResetPassword, getCurrentUser,} from "aws-amplify/auth";
import { cognitoUserPoolsTokenProvider } from "aws-amplify/auth/cognito";
import { defaultStorage, sessionStorage as armazenamentoSessao } from "aws-amplify/utils";

export const MSG_NAO_CONFIRMADO = "Confirme seu e-mail antes de entrar.";

const MENSAGENS = {
    UserNotFoundException: "E-mail ou senha incorretos.",
    NotAuthorizedException: "E-mail ou senha incorretos.",
    UserNotConfirmedException: MSG_NAO_CONFIRMADO,
    UsernameExistsException: "Já existe uma conta com esse e-mail.",
    InvalidPasswordException: "A senha não atende à política de segurança.",
    CodeMismatchException: "Código inválido.",
    ExpiredCodeException: "Código expirado. Peça um novo.",
    LimitExceededException: "Muitas tentativas. Aguarde um pouco e tente de novo.",
    TooManyRequestsException: "Muitas tentativas. Aguarde um pouco e tente de novo.",
    NetworkError: "Sem conexão. Verifique sua internet.",
};

function mensagemDeErro(err){
    return MENSAGENS[err?.name] || "Algo deu errado. Tente novamente.";
}

//GUARDA O TOKEN PARA O LEMBRAR DE MIM
export function configurarArmazenamento(lembrar){
    localStorage.setItem("lembrarDeMim", String(lembrar));
    cognitoUserPoolsTokenProvider.setKeyValueStorage(lembrar ? defaultStorage : armazenamentoSessao)
}

//DEVOLVE O USUÁRIO LOGADO
export async function usuarioAtual(){
    try{
        return await getCurrentUser();
    }catch(err){
        return null;
    }
}

export async function entrar({ email, senha, lembrar }){
    configurarArmazenamento(lembrar);

    try{
        const r = await signIn({ username: email, password: senha});

        if(r.isSignedIn){
            return "";
        }

        if(r.nextStep?.signInStep === "CONFIRM_SIGN_UP"){
            return MSG_NAO_CONFIRMADO;
        }
        return "Etapa adicional de login necessária.";
    }catch(err){
        if(err.name === "UserAlreadyAuthenticatedException"){
            return "";
        }
        return mensagemDeErro(err);
    }
}

export async function cadastrar({ nome, email, senha }){
    try{
        await signUp({
            username: email,
            password: senha,
            options: {userAttributes: {email, name: nome}},
        });
        return "";
    }catch(err){
        return mensagemDeErro(err);
    }
}

export async function confirmarCadastro({ email, codigo }) {
    try {
        await confirmSignUp({ username: email, confirmationCode: codigo });
        return "";
    } catch (err) {
        return mensagemDeErro(err);
    }
}

export async function reenviarCodigo({ email }) {
    try {
        await resendSignUpCode({ username: email });
        return "";
    } catch (err) {
        return mensagemDeErro(err);
    }
}

export async function recuperarSenha({ email }) {
    try {
        await resetPassword({ username: email });
        return "";
    } catch (err) {
        return mensagemDeErro(err);
    }
}

export async function redefinirSenha({ email, codigo, novaSenha }) {
    try {
        await confirmResetPassword({ username: email, confirmationCode: codigo, newPassword: novaSenha });
        return "";
    } catch (err) {
        return mensagemDeErro(err);
    }
}

export async function sair() {
    try {
        await signOut({global: true});
        return "";
    } catch (err) {
        return mensagemDeErro(err);
    }
}