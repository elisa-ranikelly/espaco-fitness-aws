import { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";

// LABEL, INPUT, ERRO REUTILIZÁVEIS
function CampoFormulario({id, rotulo, tipo = "text", valor, aoMudar, erro, ...resto}){
    const [mostrarSenha, setMostrarSenha] = useState(false);
    const ehSenha = tipo === "password";

    //SE FOR SENHA E O OLHO ESTIVER ATIVO, MOSTRA COMO TEXTO
    let tipoInput = tipo;
    if(ehSenha && mostrarSenha){
        tipoInput = "text"
    }

    let classeCampo = "campo";
    if(erro){
        classeCampo = "xampo campo--erro";
    }

    return(
        <div className={classeCampo}>
            <label htmlFor={id}>{rotulo}</label>

            <div className="campo-entrada">
                <input
                    id={id}
                    name={id}
                    type={tipoInput}
                    value={valor}
                    onChange={(e) => aoMudar(e.target.value)}
                    aria-invalid={erro ? "true" : "false"}
                    aria-describedby={erro ? `${id}-erro` : undefined}
                    {...resto}
                />

                {ehSenha && (
                    <button
                        type="button"
                        className="campo-olho"
                        onClick={() => setMostrarSenha(!mostrarSenha)}
                        aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                    >
                        {mostrarSenha ? <FiEyeOff /> : <FiEye />}
                    </button>
                )}
            </div>

            {erro && <span id={`${id}-erro`} className="campo-msg-erro" role="alert">{erro}</span>}
        </div>           
    );
}

export default CampoFormulario;