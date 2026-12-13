import Cabecalho from "../componentes/Cabecalho";
import "../estilos/comoFiz.css";

function ComoFiz() {
  return (
    <div className="container-como-fiz">
        <div className="pagina-titulo container">
            <h1>Como fiz</h1>
            <p>Neste vídeo apresento o desenvolvimento da minha loja virtual,
            explicando as principais tecnologias e funcionalidades utilizadas, além de compartilhar alguns impedimentos e dificuldades encontradas.</p>
        </div>

        <div className="video container">
            <iframe 
                src="https://www.youtube.com/embed/jFPk45-n6VU?si=c8TmtO5muIenUp-f" 
                title="YouTube video player" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen></iframe>
        </div>
    </div>
  );
}

export default ComoFiz;