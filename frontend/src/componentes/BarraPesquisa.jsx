import { FaSearch } from "react-icons/fa";
import "../estilos/barraPesquisa.css";

function BarraPesquisa( {busca, setBusca}){

    return(
        <div className="barra-pesquisa">
            <FaSearch className="barra-pesquisa-icone" aria-hidden="true" />
            <input 
                type="search"
                placeholder="Buscar produtos"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
            />
        </div>
    );
};

export default BarraPesquisa;