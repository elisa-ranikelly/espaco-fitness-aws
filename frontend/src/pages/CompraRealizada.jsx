import { useLocation } from "react-router-dom";
import { Link } from "react-router-dom";
import { formatarPreco } from "../utils/formatar";
import "../estilos/compraFinalizada.css";
import { FiCheckCircle } from "react-icons/fi";

function CompraRealizada(){

    const location = useLocation();
    const {produtos: produtosSelecionados = [], totalPrice} = location.state || {};

    return(
        <div className="compra-finalizada-container">
            
            <div className="confirmacao container">
                <FiCheckCircle className="confirmacao-icone" aria-hidden="true" />
                <h1>Compra finalizada</h1>
                <p>Pedido recebido! Estamos processando a sua compra.</p>
                {totalPrice !== undefined && <p className="confirmacao-total">Total do pedido: <strong>{formatarPreco(totalPrice)}</strong></p>}
            </div>

            <div className="lista-produtos">
                {produtosSelecionados.map(produto => {
                    return (
                        <div className="informacoes" key={produto.id + produto.tamanho}>
                            <h2>{produto.titulo}</h2>
                            <p>Tamanho: {produto.tamanho}</p>
                            <p>Quantidade: {produto.quantidade}</p>
                            <p>Preço: {formatarPreco(produto.preco)}</p>
                            <p className="informacoes-total">Total: {formatarPreco(produto.preco * produto.quantidade)}</p>
                        </div>
                    )
                })}
            </div>

            <div className="link-voltar-loja">
                <Link to="/" className="btn btn-primario">Voltar para a loja</Link>
            </div>
        </div>
    );
}

export default CompraRealizada;