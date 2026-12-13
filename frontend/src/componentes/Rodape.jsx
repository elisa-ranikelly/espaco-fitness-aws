import { Link } from "react-router-dom";
import "../estilos/rodape.css";

function Rodape(){
    return(
        <footer className="rodape">
            <div className="rodape-topo container">

                <div className="rodape-marca">
                    <span className="logo-rodape">ESPAÇO <strong>FITNESS</strong></span>
                    <p>Moda fitness feita para acompanhar cada treino, da primeira à última repetição.</p>
                </div>

                <nav className="rodape-coluna" aria-label="Loja">
                    <h3>Loja</h3>
                    <Link to="/">Catálogo</Link>
                    <Link to="/carrinho">Carrinho</Link>
                </nav>

                <nav className="rodape-coluna" aria-label="Conta">
                    <h3>Minha conta</h3>
                    <Link to="/login">Entrar</Link>
                    <Link to="/cadastro">Criar conta</Link>
                </nav>

                <nav className="rodape-coluna" aria-label="Projeto">
                    <h3>Projeto</h3>
                    <Link to="/como-fiz">Como fiz</Link>
                    <a href="https://github.com/elisa-ranikelly/espaco-fitness-aws" target="_blank" rel="noreferrer">GitHub</a>
                </nav>
            </div>

            <div className="rodape-base">
                <div className="container">
                    <p>© {new Date().getFullYear()} Espaço Fitness. Todos os direitos reservados.</p>
                </div>
            </div>
        </footer>
    );
}

export default Rodape;
