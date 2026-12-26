import BarraPesquisa from "../componentes/BarraPesquisa";
import "../estilos/catalogo.css";
import CardItem from "../componentes/CardItem";
import { useEffect, useState, useMemo, useRef } from "react";
import { toast } from "react-toastify";
import { PRODUCT_API_URL, AI_API_URL } from "../config";
import HeroCatalogo from "../componentes/HeroCatalogo";
import Paginacao from "../componentes/Paginacao";

const PRODUTOS_POR_PAGINA = 8;

function semAcento(texto){
    return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function Catalogo(){

    const [products, setProducts] = useState([]);
    const [busca, setBusca] = useState("");
    const [filtro, setFiltro] = useState("Todos");
    const [carregando, setCarregando] = useState(true);
    const [pagina, setPagina] = useState(1);
    const [ordem, setOrdem] = useState("relevancia");
    const [idsIA, setIdsIA] = useState(null);

    const colecaoRef = useRef(null);

    useEffect(() => {
        async function carregarProdutos() {
            try{
                const response = await fetch(`${PRODUCT_API_URL}/product`);
                if(!response.ok){
                    throw new Error("Erro ao buscar produtos.");
                }
                const data = await response.json();

                if(data.body.length === 0){
                    toast.info("Não há produtos no catálogo!");
                }

                setProducts(data.body);
            }catch(error){
                toast.error("Erro ao carregar os produtos!");
            }finally{
                setCarregando(false);
            }
        }

        carregarProdutos();
    }, []);

    const categorias = [...new Set(products.map(product => product.categoria))];

    const produtosFiltrados = useMemo(() => {
        const base = idsIA ? idsIA.map(id => products.find(p => String(p.id) === String(id))).filter(Boolean) : products;

        const lista = base.filter((product) => {
            const matchBusca = idsIA || semAcento(product.titulo).includes(semAcento(busca));
            const matchFiltro = filtro === "Todos" || product.categoria === filtro;
            return matchBusca && matchFiltro;
        })

        if(ordem === "menor") return [...lista].sort((a, b) => a.preco - b.preco);
        if(ordem === "maior") return [...lista].sort((a, b) => b.preco - a.preco);
        return lista;
    }, [products, busca, filtro, ordem, idsIA]);

    // PAGINAÇÃO
    const totalPaginas = Math.max(1, Math.ceil(produtosFiltrados.length / PRODUTOS_POR_PAGINA));
    const paginaAtual = Math.min(pagina, totalPaginas);
    const inicio = (paginaAtual - 1) * PRODUTOS_POR_PAGINA;
    const produtosDaPagina = produtosFiltrados.slice(inicio, inicio + PRODUTOS_POR_PAGINA);

    function rolarParaColecao(){
        colecaoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // SEMPRE QUE O FILTRO MUDAR VAI PARA A PÁGINA 1
    function mudarBusca(valor){ 
        setBusca(valor);
        setIdsIA(null);
        setPagina(1); 
    }

    function mudarFiltro(valor){ 
        setFiltro(valor); 
        setPagina(1); 
    }

    function mudarOrdem(valor){ 
        setOrdem(valor); 
        setPagina(1); 
    }

    function irParaPagina(numero){
        setPagina(numero);
        rolarParaColecao();
    }

    async function buscarIA(e) {
        e.preventDefault();
        if(!busca.trim()){
            return;
        }

        try{
            const r = await fetch(`${AI_API_URL}/busca`,{
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({texto: busca}),
            });
            if(!r.ok){
                throw new Error();
            }
            const d = await r.json();
            setIdsIA(d.produtos.map(p => p.id));
            setPagina(1);
        }catch{
            toast.error("Busca inteligente indisponível.");
        }
    }

    return(
        <>
            <HeroCatalogo aoVerColecao={rolarParaColecao} />

            <section className="colecao container" ref={colecaoRef} id="colecao">

                <div className="colecao-topo">
                    <h2>Nossa coleção</h2>
                </div>

                <div className="catalogo-ferramentas">
                    <form onSubmit={buscarIA}>
                        <BarraPesquisa busca={busca} setBusca={mudarBusca} />
                    </form>
                    {busca.trim() && !idsIA && (
                        <p className="dica-busca">Pressione Enter para a realização da busca.</p>
                    )}
                    {idsIA && (
                        <p className="dica-busca">
                            Resultados por significado para "{busca}".{" "}
                            <button type="button" onClick={() => mudarBusca("")}>Limpar busca</button>
                        </p>
                    )}

                    <div className="ordenacao">
                        <select
                            value={ordem}
                            onChange={(e) => mudarOrdem(e.target.value)}
                            aria-label="Ordenar produtos"
                        >
                            <option value="relevancia">Ordenar: Preço</option>
                            <option value="menor">Menor preço</option>
                            <option value="maior">Maior preço</option>
                        </select>
                    </div>
                </div>

                <div className="chips-categorias" role="group" aria-label="Categorias">
                    {["Todos", ...categorias].map(categoria => (
                        <button
                            type="button"
                            key={categoria}
                            className={`chip ${filtro === categoria ? "ativo" : ""}`}
                            onClick={() => mudarFiltro(categoria)}
                            aria-pressed={filtro === categoria}
                        >
                            {categoria}
                        </button>
                    ))}
                </div>

                <div className="catalogo-produtos">
                    {
                        carregando ? (
                            Array.from({ length: PRODUTOS_POR_PAGINA }, (_, i) => (
                                <div className="card-esqueleto" key={i} aria-hidden="true">
                                    <div className="bloco bloco-img" />
                                    <div className="bloco bloco-linha" />
                                    <div className="bloco bloco-linha curta" />
                                </div>
                            ))
                        ) : produtosDaPagina.length > 0 ? (
                            produtosDaPagina.map((product) => (
                                <CardItem key={product.id} product={product} />
                            ))
                        ) : (
                            <div className="msg-nao-encontrado">
                                <p>Nenhum produto encontrado.</p>
                            </div>
                        )
                    }
                </div>

                {!carregando && (
                    <Paginacao
                        paginaAtual={paginaAtual}
                        totalPaginas={totalPaginas}
                        aoMudar={irParaPagina}
                    />
                )}
            </section>
        </>
    );
}

export default Catalogo;