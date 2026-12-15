import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AuthLayout from "../componentes/AuthLayout";
import CampoFormulario from "../componentes/CampoFormulario";
import { useAuth } from "../context/AuthContext";
import { MSG_NAO_CONFIRMADO } from "../services/auth";
import { validarEmail } from "../utils/validacoes";

function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { entrar } = useAuth();
  const [lembrar, setLembrar] = useState(true);
  //VERIFICA SE VEIO DE UM APÁGINA PROTEGIDA
  const voltarPara = location.state?.voltarPara;

  async function enviar(event) {
    event.preventDefault();

    const erroEmail = validarEmail(email);
        if (erroEmail) {
            toast.error(erroEmail);
            return;
        }

        if (!senha) {
            toast.error("Informe sua senha.");
            return;
        }

        setEnviando(true);
        const erro = await entrar({ email, senha, lembrar });
        setEnviando(false);

        if (erro === MSG_NAO_CONFIRMADO) {
            toast.info("Você precisa confirmar seu e-mail.");
            navigate(`/confirmar?email=${encodeURIComponent(email)}`);
            return;
        }

        if (erro) {
            toast.error(erro);
            return;
        }

        toast.success("Login realizado com sucesso!");
        navigate(voltarPara || "/", { replace: true });
  }

  return (
    <AuthLayout
      titulo="Bem-vinda de volta"
      subtitulo={voltarPara ? "Faça login para continuar sua compra." : "Entre na sua conta para acompanhar seus pedidos."}
    >
      <form onSubmit={enviar} className="auth-form" noValidate>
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
          autoComplete="current-password"
          valor={senha}
          aoMudar={setSenha}
          required        
        />

        <div className="auth-linha">
            <label className="auth-check">
                <input
                    type="checkbox"
                    checked={lembrar}
                    onChange={(e) => setLembrar(e.target.checked)}
                /> Lembrar de mim
            </label>
            <Link to="/esqueci-senha" className="auth-link">
                Esqueci a senha
            </Link>
        </div>

        <button
          type="submit"
          className="btn btn-primario btn-bloco"
          disabled={enviando}
        >
          {enviando ? "Entrando..." : "Entrar"}
        </button>
      </form>

      <p className="auth-troca">
        Ainda não tem uma conta? <Link to="/cadastro">Cadastre-se</Link>
      </p>
    </AuthLayout>
  );
}
export default Login;
