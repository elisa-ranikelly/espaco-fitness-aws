import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import AuthLayout from "../componentes/AuthLayout";
import CampoFormulario from "../componentes/CampoFormulario";
import { confirmarCadastro, reenviarCodigo } from "../services/auth";

function Confirmar() {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const email = params.get("email") || "";
    const [codigo, setCodigo] = useState("");
    const [enviando, setEnviando] = useState(false);

    async function enviar(event) {
        event.preventDefault();

        if (codigo.trim().length < 6) {
            toast.error("Digite o código de 6 dígitos.");
            return;
        }

        setEnviando(true);
        const erro = await confirmarCadastro({ email, codigo: codigo.trim() });
        setEnviando(false);

        if (erro) {
            toast.error(erro);
            return;
        }

        toast.success("E-mail confirmado! Agora é só entrar.");
        navigate("/login");
    }

    async function reenviar() {
        const erro = await reenviarCodigo({ email });

        if (erro) {
            toast.error(erro);
            return;
        }

        toast.info("Enviamos um novo código.");
    }

    return (
        <AuthLayout titulo="Confirme seu e-mail" subtitulo={`Enviamos um código para ${email}.`}>
            <form className="auth-form" onSubmit={enviar} noValidate>
                <CampoFormulario
                    id="codigo"
                    rotulo="Código"
                    placeholder="000000"
                    valor={codigo}
                    aoMudar={setCodigo}
                />
                <button type="submit" className="btn btn-primario btn-bloco" disabled={enviando}>
                    {enviando ? "Confirmando..." : "Confirmar"}
                </button>
            </form>
            <p className="auth-troca">
                Não recebeu? <button type="button" className="auth-link" onClick={reenviar}>Reenviar código</button>
            </p>
        </AuthLayout>
    );
}
export default Confirmar;