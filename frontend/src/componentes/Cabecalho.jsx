import { useContext, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { FiShoppingBag, FiUser, FiMenu, FiX } from "react-icons/fi";
import CarrinhoContext from "../context/CarrinhoContext";
import "../estilos/cabecalho.css";

function Cabecalho(){
    const { carrinho } = useContext(CarrinhoContext);
    const [menuAberto, setMenuAberto] = useState(false);

    const totalItensCarrinho = carrinho.reduce((total, produto) => total + produto.quantidade, 0);
    const fecharMenu = () => {
        setMenuAberto(false);
    }

    return(
        <header className="cabecalho">
            <div className="cabecalho-interno container">
                <Link to="/" className="logo" onClick={fecharMenu}>
                   ESPAÇO <strong>FITNESS</strong>
                </Link>

                <nav className={`cabecalho-nav ${menuAberto ? "aberto" : ""}`} aria-label="Principal">
                    <NavLink to="/" end onClick={fecharMenu}>Catálogo</NavLink>
                    <NavLink to="/como-fiz" onClick={fecharMenu}>Como fiz</NavLink>
                </nav>

                <div className="cabecalho-acoes">
                    <Link to="/login" className="acao-entrar" onClick={fecharMenu}>
                        <FiUser aria-hidden="true" />
                        <span>Entrar</span>
                    </Link>

                    <Link to="/carrinho" className="acao-carrinho" aria-label={`Carrinho, ${totalItensCarrinho} itens`} onClick={fecharMenu}>
                        <FiShoppingBag aria-hidden="true" />
                        {totalItensCarrinho > 0 && <span className="badge-carrinho">{totalItensCarrinho}</span>}
                    </Link>

                    <button
                        type="button"
                        className="btn-menu"
                        aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
                        aria-expanded={menuAberto}
                        onClick={() => setMenuAberto(!menuAberto)}
                    >
                        {menuAberto ? <FiX /> : <FiMenu />}
                    </button>
                </div>
            </div>
        </header>
    );
}
export default Cabecalho;


            