import { FiArrowDown } from "react-icons/fi";
import fotoHero from "../assets/foto-home.png";
import "../estilos/hero.css";

function HeroCatalogo({ aoVerColecao }){
    return(
        <section className="hero">
            <div className="hero-interno container">

                <div className="hero-texto">
                    <span className="hero-selo">Nova coleção</span>

                    <h1>
                        Seu treino.<br />
                        Seu <em>estilo.</em><br />
                        Sua melhor versão.
                    </h1>

                    <p>Roupas fitness de alta qualidade, para te ajudar em cada evolução.</p>

                    <div className="hero-botoes">
                        <button type="button" className="btn btn-primario" onClick={aoVerColecao}>
                            Ver coleção <FiArrowDown aria-hidden="true" />
                        </button>
                    </div>
                </div>

                <div className="hero-imagem">
                    <img src={fotoHero} alt="Modelo usando top fitness preto" width="700" height="1050" />
                </div>
            </div>

            <ul className="hero-diferenciais container">
                <li><strong>Alta performance</strong><span>Tecidos que acompanham o movimento</span></li>
                <li><strong>Modelagem que valoriza</strong><span>Conforto do treino ao dia a dia</span></li>
                <li><strong>Várias cores e tamanhos</strong><span>Do P ao GG</span></li>
            </ul>
        </section>
    );
}

export default HeroCatalogo;