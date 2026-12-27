import "../estilos/carrinho.css";
import { Link, useNavigate } from "react-router-dom";
import { useContext, useState } from "react";
import CarrinhoContext from "../context/CarrinhoContext";
import CardCarrinho from "../componentes/CardCarrinho";
import { toast } from "react-toastify";
import { BASKET_API_URL } from "../config";
import { cabecalhosAutenticados } from "../services/sessao";
import { formatarPreco } from "../utils/formatar";

function Carrinho(){

    const {carrinho, setCarrinho} = useContext(CarrinhoContext);

    const produtosSelecionados = carrinho.filter(produto => produto.selecionado);

    const quantProdutos = produtosSelecionados.reduce((acumulador, produto) => {
        return acumulador + produto.quantidade}, 0);

    const total = produtosSelecionados.reduce((acumulador, produto) => {
        return acumulador + produto.preco * produto.quantidade}, 0);

    const navigate = useNavigate();
    const [compra, setCompra] = useState(false);

    /*async function finalizarCompra() {
        
        if(produtosSelecionados.length === 0){
            toast.error("Selecione os itens que deseja comprar!");
            return;
        }
        setCompra(true);

        try{
            const userName = obterUserName();

            //SALVA NO SERVIDOR SÓ OS ITENS SELECIONADOS PARA COMPRA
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
    }*/
       async function finalizarCompra() {
        
        if(produtosSelecionados.length === 0){
            toast.error("Selecione os itens que deseja comprar!");
            return;
        }
        setCompra(true);

        try{
            const headers = await cabecalhosAutenticados();

            //ENVIA SÓ O QUE IDENTIFICA O ITEM, O SERVIDOR BUSCA O PREÇO E O TÍTULO NO CATÁLOGO
            const salvar = await fetch(`${BASKET_API_URL}/basket`, {
                method: "POST",
                headers,
                body: JSON.stringify({
                    items: produtosSelecionados.map(({ id, tamanho, quantidade }) => ({
                        id,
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
                headers,
                body: JSON.stringify({}),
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
            if(error.message === "Sessão expirada"){
                toast.error("Sua sessão expirou. Entre novamente.");
                navigate("/login");
                return;
            }
            toast.error("Erro ao finalizar compra. Tente novamente");
            setCompra(false);
        } 
    }

    return (
        <div className="carrinho-container">

            <div className="pagina-titulo container">
                <h1>Carrinho</h1>
                <p>Confira os itens adicionados e finalize sua compra</p>
            </div>

            <div className="conteudo-carrinho container">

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
                        <p><span>Itens selecionados</span><span>{quantProdutos}</span></p>
                        <p className="linha-total"><span>Total</span><span>{formatarPreco(total)}</span></p>

                        <button className="btn-finalizar" onClick={finalizarCompra}>{compra ? "Finalizando..." : "Finalizar Compra"}</button>
                    </div>
                ) : (
                    <div className="msg-carrinho-vazio">
                        <p>Seu carrinho está vazio.</p>
                        <Link to="/" className="btn btn-primario">Ver coleção</Link>
                    </div>
            )}
            </div>
        </div>
    );
}

export default Carrinho;