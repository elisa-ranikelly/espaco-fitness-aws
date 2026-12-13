import { Link } from "react-router-dom";
import "../estilos/cardItem.css";
import { formatarPreco, urlImagem } from "../utils/formatar";

function CardItem({ product}){
    return(
        <Link to={`/detalhes-produto/${product.id}`} className="card-itens">
            <div className="card-imagem">
            
                <img
                    src={urlImagem(product.imagem)}
                    alt={product.titulo}
                    className="img-produto"
                    width="600"
                    height="800"
                    loading="lazy"
                />

            </div>

            <div className="info-catalogo">
                <h2>{product.titulo}</h2>
                <p className="card-cor">{product.cor}</p>
                <p className="card-preco">{formatarPreco(product.preco)}</p>
            </div>
        </Link>
    );
}

export default CardItem;