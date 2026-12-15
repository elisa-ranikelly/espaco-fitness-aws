import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function RotaProtegida({children}){
    const {usuario, carregando} = useAuth();
    const location = useLocation();

    if(carregando){
        return <p>Carregando...</p>
    }

    if(!usuario){
         return <Navigate to="/login" state={{ voltarPara: location.pathname }} replace />;
    }

    return children;
}

export default RotaProtegida;