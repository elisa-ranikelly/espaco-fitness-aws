import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import "../estilos/paginacao.css";

function gerarPaginas(atual, total){
    if(total <= 7){
        return Array.from({ length: total }, (_, i) => i + 1);
    }

    const paginas = [1];
    const inicio = Math.max(2, atual - 1);
    const fim = Math.min(total - 1, atual + 1);

    if(inicio > 2) paginas.push("...");
    for(let i = inicio; i <= fim; i++) paginas.push(i);
    if(fim < total - 1) paginas.push("...");

    paginas.push(total);
    return paginas;
}

function Paginacao({ paginaAtual, totalPaginas, aoMudar }){
    if(totalPaginas <= 1) return null;

    return(
        <nav className="paginacao" aria-label="Paginação">
            <button
                type="button"
                className="pag-seta"
                onClick={() => aoMudar(paginaAtual - 1)}
                disabled={paginaAtual === 1}
                aria-label="Página anterior"
            >
                <FiChevronLeft />
            </button>

            {gerarPaginas(paginaAtual, totalPaginas).map((pagina, indice) => (
                pagina === "..." ? (
                    <span key={`reticencias-${indice}`} className="pag-reticencias">…</span>
                ) : (
                    <button
                        type="button"
                        key={pagina}
                        className={`pag-numero ${pagina === paginaAtual ? "ativa" : ""}`}
                        onClick={() => aoMudar(pagina)}
                        aria-current={pagina === paginaAtual ? "page" : undefined}
                        aria-label={`Página ${pagina}`}
                    >
                        {pagina}
                    </button>
                )
            ))}

            <button
                type="button"
                className="pag-seta"
                onClick={() => aoMudar(paginaAtual + 1)}
                disabled={paginaAtual === totalPaginas}
                aria-label="Próxima página"
            >
                <FiChevronRight />
            </button>
        </nav>
    );
}

export default Paginacao;
