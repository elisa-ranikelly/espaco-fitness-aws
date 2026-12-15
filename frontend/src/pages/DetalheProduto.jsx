import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { FiShoppingCart  } from "react-icons/fi";
import "../estilos/detalheProduto.css";
import { useContext } from "react";
import CarrinhoContext from "../context/CarrinhoContext";
import { PRODUCT_API_URL } from "../config";
import { formatarPreco, urlImagem } from "../utils/formatar";
import { useExigirLogin } from "../hooks/useExigirLogin";

function DetalheProduto(){

    const {id} = useParams();

    const [produtoSelecionado, setProdutoSelecionado] = useState("");
    const [quantidade, setQuantidade] = useState(1);
    const [tamanhoSelecionado, setTamanhoSelecionado] = useState("");
    const { carrinho, setCarrinho} = useContext(CarrinhoContext);
    const exigirLogin = useExigirLogin();

    //Quero executar uma determinada função quando acontecer de terminada situação
    useEffect(() => {
        async function carregarProduto() {
            try{
                const response = await fetch(`${PRODUCT_API_URL}/product/${id}`);

                if(!response.ok){
                    throw new Error("Erro ao buscar o produto");
                }

                const data = await response.json();
                const resul = data.body

                if(!resul || !resul.id){
                    toast.info("Nenhum produto encontrado!");
                    return;
                }

                setProdutoSelecionado(resul);
            }catch(error){
                toast.error("Erro ao carregar detalhes do produto.")
            }
        }
        carregarProduto(); 
    }, [id]);

    if(produtoSelecionado === ""){
        return <p className="msg-nao-encontrado">Carregando produto...</p>
    }

    function diminuirQuantidade(){
        if(quantidade > 1){
           setQuantidade(quantidade - 1);
        }
    }

    function aumentarQuantidade(){
        if(tamanhoSelecionado === ""){
            toast.info("Selecione o tamanho que deseja!");
            return;
        }

        const quantidadeDisponivel = produtoSelecionado.quantidade[tamanhoSelecionado];

        const produtoNoCarrinho = carrinho.find(produto => produto.id === produtoSelecionado.id && produto.tamanho === tamanhoSelecionado);

        let quantCarrinho = 0;

        if(produtoNoCarrinho){
            quantCarrinho = produtoNoCarrinho.quantidade;
        }

        if(quantCarrinho + quantidade + 1 > quantidadeDisponivel){
            toast.info("Quantidade indisponível para o tamanho escolhido!");
            return;
        }

        setQuantidade(quantidade + 1);
    }

    function selecionarTamanho(tamanhoEscolhido){
        setTamanhoSelecionado(tamanhoEscolhido);
        setQuantidade(1);
    }

    function adicionarCarrinho(){
        if(!exigirLogin()){
            return
        }
        if(tamanhoSelecionado === ""){
            toast.info("Selecione um tamanho antes de adicionar ao carrinho!");
            return;
        }

        const produtoAdicionado = {
            id: produtoSelecionado.id,
            titulo: produtoSelecionado.titulo,
            imagem: produtoSelecionado.imagem,
            preco: produtoSelecionado.preco,
            tamanho: tamanhoSelecionado,
            quantidade: quantidade,
            selecionado: false
        };

        const produtoExistente = carrinho.find(produto => produto.id === produtoAdicionado.id && produto.tamanho === produtoAdicionado.tamanho);

        const quantDisponivel = produtoSelecionado.quantidade[tamanhoSelecionado];

        let quantidadeNoCarrinho = 0;

        if(produtoExistente){
            quantidadeNoCarrinho = produtoExistente.quantidade
        }else{
            quantidadeNoCarrinho = 0;
        }

        if(quantidadeNoCarrinho + quantidade > quantDisponivel){
            toast.info("Quantidade indisponível!");
            return;
        }

        if(produtoExistente){
            const novaQuant = carrinho.map(produto => {
                if(produto.id === produtoAdicionado.id && produto.tamanho === produtoAdicionado.tamanho){
                    return {...produto, quantidade: produto.quantidade + produtoAdicionado.quantidade}
                }
                return produto;
            });

            setCarrinho(novaQuant);
        }else{
            const novoProduto = [...carrinho, produtoAdicionado];
            setCarrinho(novoProduto);
        }
        setQuantidade(1);
        toast.success("Produto adicionado ao carrinho com sucesso!");
    }

    function verificarDisponibilidade(tamanho){
        const produtoCarrinho = carrinho.find(produto => produto.id === produtoSelecionado.id && produto.tamanho === tamanho);

        let quantNoCarrinho = 0;

        if(produtoCarrinho){
            quantNoCarrinho = produtoCarrinho.quantidade;
        }

        const quantRestante = produtoSelecionado.quantidade[tamanho] - quantNoCarrinho;

        return quantRestante > 0;
    }

    return(
        <div className="detalhe-produto-container">

            <nav className="breadcrumb container" aria-label="Você está em">
                <Link to="/">Catálogo</Link>
                <span>/</span>
                <span>{produtoSelecionado.categoria}</span>
            </nav>

            <div className="detalhe-produto container">

                <div className="img-detalhe">
                    <img src={urlImagem(produtoSelecionado.imagem)} alt={produtoSelecionado.titulo} />
                </div>

                <div className="info-detalhes">
                    <h1>{produtoSelecionado.titulo}</h1>
                    <h2>{formatarPreco(produtoSelecionado.preco)}</h2>

                    <div className="info-item">
                        <p className="rotulo">Cor</p>
                        <p>{produtoSelecionado.cor}</p>
                    </div>

                    <div className="info-item">
                        <p className="rotulo">Tamanho</p>
                        
                        <div className="tamanhos">

                            {produtoSelecionado.tamanhos.map(tamanho => {
                                return(
                                    <button
                                        key={tamanho}
                                        onClick={() => selecionarTamanho(tamanho)}
                                        disabled={!verificarDisponibilidade(tamanho)}
                                        className={tamanhoSelecionado === tamanho ? "tamanho-selecionado" : ""}>{tamanho}
                                    </button>
                                );
                                
                            })}
                        </div>
                        
                    </div>

                    <div className="info-item">
                        <p className="rotulo">Descrição</p>
                        <p className="descricao">{produtoSelecionado.descricao}</p>
                    </div>

                    <div className="quant-btn-adicionar">
                        <div className="quantidade">

                            <button type="button" onClick={diminuirQuantidade} aria-label="Diminuir quantidade">-</button>
                            <p className="p-quantidade">{quantidade}</p>
                            <button type="button" onClick={aumentarQuantidade} aria-label="Aumentar quantidade">+</button>

                        </div>

                        <button className="btn-adicionar" onClick={adicionarCarrinho}><FiShoppingCart className="icone-adicionar"/>Adicionar ao Carrinho</button>
                    </div>

                </div>
            </div>
        </div>
    );
}

export default DetalheProduto;