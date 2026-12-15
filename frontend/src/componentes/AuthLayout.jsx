import { Link } from "react-router-dom";
import fotoHero from "../assets/foto-home.png";
import "../estilos/auth.css";

// ESTRUTURA DE LOGIN E CADASTRO
function AuthLayout({titulo, subtitulo, children}){
    return(
        <div className="auth">
            <aside className="auth-painel">
                <Link to="/" className="auth-logo">ESPAÇO <strong>FITNESS</strong></Link>

                <div className="auth-painel-texto">
                    <h2>Seu treino.<br/>Seu <em>estilo.</em></h2>
                    <p>Crie sua conta e acompanhe seus pedidos.</p>
                </div>

                <img src={fotoHero} alt="" aria-hidden="true" />
            </aside>

            <section className="auth-conteudo">
                <div className="auth-cartao">
                    <h1>{titulo}</h1>
                    <p>{subtitulo}</p>
                    {children}
                </div>
            </section>
        </div>
    );
}
export default AuthLayout;