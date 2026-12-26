import { Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Cabecalho from "./Cabecalho";
import Rodape from "./Rodape";
import "../estilos/layout.css";
import Chat from "./Chat";

function Layout(){
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);

    return(
        <div className="app-layout">
            <Cabecalho />
            <main className="app-conteudo">
                <Outlet />
            </main>
            <Rodape />
            <Chat />
        </div>
    );
}

export default Layout;