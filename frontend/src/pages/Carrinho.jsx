import Cabecalho from "../componentes/Cabecalho";
import "../estilos/carrinho.css";
import { Link, useNavigate } from "react-router-dom";
import { useContext, useState } from "react";
import CarrinhoContext from "../context/CarrinhoContext";
import CardCarrinho from "../componentes/CardCarrinho";
import { toast } from "react-toastify";
import { BASKET_API_URL } from "../config";
import { obterUserName } from "../usuario";

function Carrinho(){

    const {carrinho, setCarrinho} = useContext(CarrinhoContext);

    const produtosSelecionados = carrinho.filter(produto => produto.selecionado);

    const quantProdutos = produtosSelecionados.reduce((acumulador, produto) => {
        return acumulador + produto.quantidade}, 0);

    const total = produtosSelecionados.reduce((acumulador, produto) => {
        return acumulador + produto.preco * produto.quantidade}, 0);

    const navigate = useNavigate();
    const [compra, setCompra] = useState(false);

    async function finalizarCompra() {
        
        if(produtosSelecionados.length === 0){
            toast.error("Selecione os itens que deseja comprar!");
            return;
        }
        setCompra(true);

        try{
            const userName = obterUserName();

            //SALA NO SERVIDOR SÓ OS ITENS SELECIONADOS PARA COMPRA
            const salvar = await fetch(`${BASKET_API_URL}/basket`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"},
                body: JSON.stringify({
                    userName,
                    items: produtosSelecionados.map(({ id, titulo, preco, tamanho, quantidade }) => ({
                        id,
                        titulo,
                        preco,
                        tamanho,
                        quantidade
                    })),
                }),
            });

            if(!salvar.ok){
                throw new Error("Erro ao salvar o carrinho");
            }

            const checkout = await fetch(`${BASKET_API_URL}/basket/checkout`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({ userName }),
            });

            if(!checkout.ok){
                throw new Error("Erro ao finalizar a compra");
            }
            const resultado = await checkout.json();

            setCarrinho(carrinho.filter(produto => !produto.selecionado));

            navigate("/compra-realizada", { 
                state: { 
                    produtos: produtosSelecionados,
                    totalPrice: resultado.body.checkoutPayload.totalPrice
                 }});
        } catch (error) {
            toast.error("Erro ao finalizar compra. Tente novamente");
            setCompra(false);
        } 
    }

    return (
        <div className="carrinho-container">

            <div className="cabecalho-catalogo">
                <Cabecalho />
                <Link to="/catalogo" className="link-carrinho">Catálogo 
                </Link>
            </div>

            <div className="catalogo-titulo">
                <h1>CARRINHO</h1>
                <p>Confira os itens adicionados e finalize sua compra</p>
            </div>

            <div className="conteudo-carrinho">

                <div className="lista-carrinho">
                    {carrinho.map(produto => {
                        return(
                            <CardCarrinho
                                key={produto.id + produto.tamanho}
                                product={produto}
                            />
                        );
                    })}
                </div>
                {carrinho.length > 0 ? (
                    <div className="detalhes-compra">
                        <h1>Resumo do Pedido</h1>
                        <p>Total de itens: {quantProdutos}</p>
                        <p>Total: R$ {total.toFixed(2)}</p>

                        <button className="btn-finalizar" onClick={finalizarCompra}>{compra ? "Finalizando..." : "Finalizar Compra"}</button>
                    </div>
                ) : (
                    <div className="msg-carrinho-vazio">
                        <p className="msg-nao-encontrado">Seu carrinho está vazio.</p>
                    </div>
            )}
            </div>
        </div>
    );
}

export default Carrinho;