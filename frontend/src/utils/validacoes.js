const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validarEmail(email){
    if(!email.trim()) {
        return "Informe seu e-mail.";
    }
    if(!REGEX_EMAIL.test(email)) {
        return "Digite um e-mail válido.";
    }
    return "";
}

export const REGRAS_SENHA = [
    { id: "tamanho", texto: "Pelo menos 8 caracteres", teste: (s) => s.length >= 8 },
    { id: "maiuscula", texto: "Uma letra maiúscula", teste: (s) => /[A-Z]/.test(s) },
    { id: "minuscula", texto: "Uma letra minúscula", teste: (s) => /[a-z]/.test(s) },
    { id: "numero", texto: "Um número", teste: (s) => /\d/.test(s) },
    { id: "simbolo", texto: "Um símbolo (ex.: ! @ # $)", teste: (s) => /[^A-Za-z0-9]/.test(s) },
];

export function validarSenhaForte(senha){
    if(!senha) {
        return "Crie uma senha.";
    }
    if(!REGRAS_SENHA.every(regra => regra.teste(senha))) {
        return "A senha não atende a todos os requisitos.";
    }
    return "";
}