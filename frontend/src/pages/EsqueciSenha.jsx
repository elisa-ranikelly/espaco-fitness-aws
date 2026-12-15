import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AuthLayout from "../componentes/AuthLayout";
import CampoFormulario from "../componentes/CampoFormulario";
import { recuperarSenha, redefinirSenha } from "../services/auth";
import { REGRAS_SENHA, validarEmail, validarSenhaForte } from "../utils/validacoes";
import { FiCheck } from "react-icons/fi";

function EsqueciSenha() {
    const navigate = useNavigate();
    const [etapa, setEtapa] = useState(1);
    const [email, setEmail] = useState("");
    const [codigo, setCodigo] = useState("");
    const [novaSenha, setNovaSenha] = useState("");
    const [confirmarSenha, setConfirmarSenha] = useState("");
    const [enviando, setEnviando] = useState(false);

    async function pedirCodigo(event) {
        event.preventDefault();

        const erroEmail = validarEmail(email);
        if (erroEmail) {
            toast.error(erroEmail);
            return;
        }

        setEnviando(true);
        const erro = await recuperarSenha({ email });
        setEnviando(false);

        if (erro) {
            toast.error(erro);
            return;
        }

        toast.success("Enviamos um código para o seu e-mail.");
        setEtapa(2);
    }

    async function trocarSenha(event) {
        event.preventDefault();

        if (codigo.trim().length < 6) {
            toast.error("Digite o código de 6 dígitos.");
            return;
        }

        const erroSenha = validarSenhaForte(novaSenha);
        if (erroSenha) {
            toast.error(erroSenha);
            return;
        }

        if (confirmarSenha !== novaSenha) {
            toast.error("As senhas não coincidem.");
            return;
        }

        setEnviando(true);
        const erro = await redefinirSenha({ email, codigo: codigo.trim(), novaSenha });
        setEnviando(false);

        if (erro) {
            toast.error(erro);
            return;
        }

        toast.success("Senha alterada! Agora é só entrar.");
        navigate("/login");
    }

    async function reenviarCodigo() {
        const erro = await recuperarSenha({ email });

        if (erro) {
            toast.error(erro);
            return;
        }

        toast.info("Enviamos um novo código.");
    }

    //ETAPA 1: PEDIR CÓDIGO
    if (etapa === 1) {
        return (
            <AuthLayout
                titulo="Esqueceu a senha?"
                subtitulo="Informe seu e-mail e enviaremos um código para você criar uma nova senha."
            >
                <form className="auth-form" onSubmit={pedirCodigo} noValidate>
                    <CampoFormulario
                        id="email"
                        rotulo="E-mail"
                        tipo="email"
                        placeholder="Digite seu e-mail"
                        autoComplete="email"
                        valor={email}
                        aoMudar={setEmail}
                        required
                    />

                    <button type="submit" className="btn btn-primario btn-bloco" disabled={enviando}>
                        {enviando ? "Enviando..." : "Enviar código"}
                    </button>
                </form>

                <p className="auth-troca">
                    Lembrou a senha? <Link to="/login">Entrar</Link>
                </p>
            </AuthLayout>
        );
    }

    // ETAPA 2: CÓDIGO + SENHA
    return (
        <AuthLayout
            titulo="Crie uma nova senha"
            subtitulo={`Digite o código enviado para ${email} e escolha a nova senha.`}
        >
            <form className="auth-form" onSubmit={trocarSenha} noValidate>
                <CampoFormulario
                    id="codigo"
                    rotulo="Código"
                    placeholder="000000"
                    autoComplete="one-time-code"
                    valor={codigo}
                    aoMudar={setCodigo}
                    required
                />

                <CampoFormulario
                    id="novaSenha"
                    rotulo="Nova senha"
                    tipo="password"
                    placeholder="Digite a nova senha"
                    autoComplete="new-password"
                    valor={novaSenha}
                    aoMudar={setNovaSenha}
                    required
                />

                <ul className="regras-senha" aria-label="Requisitos da senha">
                    {REGRAS_SENHA.map(regra => (
                        <li key={regra.id} className={regra.teste(novaSenha) ? "ok" : ""}>
                            <FiCheck aria-hidden="true" /> {regra.texto}
                        </li>
                    ))}
                </ul>

                <CampoFormulario
                    id="confirmarSenha"
                    rotulo="Confirmar nova senha"
                    tipo="password"
                    placeholder="Repita a nova senha"
                    autoComplete="new-password"
                    valor={confirmarSenha}
                    aoMudar={setConfirmarSenha}
                    required
                />

                <button type="submit" className="btn btn-primario btn-bloco" disabled={enviando}>
                    {enviando ? "Salvando..." : "Salvar nova senha"}
                </button>
            </form>

            <p className="auth-troca">
                Não recebeu? <button type="button" className="auth-link" onClick={reenviarCodigo}>Reenviar código</button>
            </p>
        </AuthLayout>
    );
}
export default EsqueciSenha;