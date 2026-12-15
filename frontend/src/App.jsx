import { Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Layout from "./componentes/Layout";
import Catalogo from "./pages/Catalogo";
import DetalheProduto from "./pages/DetalheProduto";
import Carrinho from "./pages/Carrinho";
import CompraRealizada from "./pages/CompraRealizada";
import ComoFiz from "./pages/ComoFiz";
import Login from "./pages/Login";
import Cadastro from "./pages/Cadastro";
import RotaProtegida from "./componentes/RotaProtegida";
import ConfirmarEmail from "./pages/ConfirmarEmail";
import EsqueciSenha from "./pages/EsqueciSenha";


function App(){
  return(
    <>
      <Routes>
        <Route element={<Layout />}>
          {/* ROTAS PÚBLICAS */}
          <Route path="/" element={<Catalogo />} />
          <Route path="/detalhes-produto/:id" element={<DetalheProduto />} />
          <Route path="/como-fiz" element={<ComoFiz />} />
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Cadastro />} />
          <Route path="/confirmar" element={<ConfirmarEmail />} />
          <Route path="/esqueci-senha" element={<EsqueciSenha />} />

          {/* ROTAS QUE EXIGEM LOGIN */}
          <Route path="/carrinho" element={<RotaProtegida><Carrinho /></RotaProtegida>} />
          <Route path="/compra-realizada" element={<RotaProtegida><CompraRealizada /></RotaProtegida>} />
        </Route>

        <Route path="/catalogo" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      
      <ToastContainer
        position="top-center"
        autoClose={2000}
        hideProgressBar={false}
        closeOnClick
        pauseOnFocusLoss
        pauseOnHover
      />
    </>
  );
};

export default App;
