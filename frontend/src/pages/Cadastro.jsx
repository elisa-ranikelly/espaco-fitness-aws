import { useState } from "react";
import { FiCheck } from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AuthLayout from "../componentes/AuthLayout";
import CampoFormulario from "../componentes/CampoFormulario";
import { cadastrar } from "../services/auth";
import { REGRAS_SENHA, validarEmail, validarSenhaForte } from "../utils/validacoes";

function Cadastro() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();

  async function enviar(event) {
    event.preventDefault();

    if (nome.trim().length < 2) {
        toast.error("Informe seu nome.");
        return;
    }

    const erroEmail = validarEmail(email);
    if (erroEmail) {
        toast.error(erroEmail);
        return;
    }

    const erroSenha = validarSenhaForte(senha);
    if (erroSenha) {
        toast.error(erroSenha);
        return;
    }

    if (confirmarSenha !== senha) {
        toast.error("As senhas não coincidem.");
        return;
    }

    setEnviando(true);
    const erro = await cadastrar({ nome: nome.trim(), email, senha });
    setEnviando(false);

    if (erro) {
        toast.error(erro);
        return;
    }

    toast.success("Conta criada! Enviamos um código para o seu e-mail.");
    navigate(`/confirmar?email=${encodeURIComponent(email)}`);
  }

  return (
    <AuthLayout
      titulo="Crie sua conta"
      subtitulo="Cadastre-se na Espaço Fitness e aproveite para fazer suas compras."
    >
      <form className="auth-form" onSubmit={enviar} noValidate>
        <CampoFormulario
          id="nome"
          rotulo="Nome completo"
          placeholder="Digite seu nome completo"
          valor={nome}
          aoMudar={setNome}
          required
        />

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

        <CampoFormulario
          id="senha"
          rotulo="Senha"
          tipo="password"
          placeholder="Digite sua senha"
          valor={senha}
          aoMudar={setSenha}
          required
        />

        <ul className="regras-senha" aria-label="Requisitos da senha">
          {REGRAS_SENHA.map((regra) => (
            <li key={regra.id} className={regra.teste(senha) ? "ok" : ""}>
              <FiCheck aria-hidden="true" /> {regra.texto}
            </li>
          ))}
        </ul>

        <CampoFormulario
          id="confirmarSenha"
          rotulo="Confirmar senha"
          tipo="password"
          placeholder="Repita a sua senha"
          valor={confirmarSenha}
          aoMudar={setConfirmarSenha}
          required
        />

        <button
          type="submit"
          className="btn btn-primario btn-bloco"
          disabled={enviando}
        >
          {enviando ? "Criando conta..." : "Criar conta"}
        </button>
      </form>

      <p className="auth-troca">
        Já possui uma conta? <Link to="/login">Entrar</Link>
      </p>
    </AuthLayout>
  );
}
export default Cadastro;
