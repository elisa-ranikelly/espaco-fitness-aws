import { createContext, useContext, useEffect, useState } from "react";
import * as auth from "../services/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }){
    const [usuario, setUsuario] = useState(null);
    const [carregando, setCarregando] = useState(true);

    async function carregarUsuario(){
        const atual = await auth.usuarioAtual();
        setUsuario(atual);
        setCarregando(false);
    }

    useEffect(() => {
        carregarUsuario();
    }, []);

    async function entrar(dados) {
        const erro = await auth.entrar(dados);
        if(erro){
            return erro;
        }
        await carregarUsuario();
        return "";
    }

    async function sair(){
        await auth.sair();
        setUsuario(null);
    }

    return (
        <AuthContext.Provider value={{ usuario, carregando, entrar, sair }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(){
    return useContext(AuthContext);
}