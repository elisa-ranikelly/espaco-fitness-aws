// A LOJA NÃO POSSUI UM LOGIN
export function obterUserName(){
    let userName = localStorage.getItem("userName");
    if(!userName){
        userName = crypto.randomUUID();
        localStorage.setItem("userName", userName);
    }
    return userName;
};