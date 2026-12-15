import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";

export function useExigirLogin(){
    const { usuario } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    //VERIFICA SE O USUÁRIO ESTÁ LOGADO
    return function exigirLogin(){
        if(usuario){
            return true;
        }
        toast.info("Faça login para continuar.");
        navigate("/login", { state: {voltarPara: location.pathname}});
        return false;
    };
}