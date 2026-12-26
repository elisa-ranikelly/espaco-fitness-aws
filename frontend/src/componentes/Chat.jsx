import { useState } from "react";
import { Link } from "react-router-dom";
import { AI_API_URL } from "../config";
import { formatarPreco } from "../utils/formatar";
import "../estilos/chat.css";

function Chat(){
    const [aberto, setAberto] = useState(false);
    const [texto, setTexto] = useState("");
    const [mensagens, setMensagens] = useState([]);
    const [enviando, setEnviando] = useState(false);

    async function enviar(e){
        e.preventDefault();
        const pergunta = texto.trim();
        if(!pergunta || enviando){
            return;
        }

        const historico = mensagens.filter((m) => !m.erro);
        const novas = [...mensagens, {role: "user", texto: pergunta}];
        setMensagens(novas);
        setTexto("");
        setEnviando(true);

        try{
            const r = await fetch(`${AI_API_URL}/chat`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({texto: pergunta, historico}),
            });

            if(!r.ok){
                throw new Error();
            }
            const d = await r.json();
            setMensagens([...novas, {role: "assistant", texto: d.resposta, produtos: d.produtos}]);
        }catch{
            setMensagens([...novas, {role: "assistant", texto: "Não consegui responder agora.", erro: true}]);
        }finally{
            setEnviando(false);
        }
    }

    if(!aberto){
        return <button className="chat-botao" onClick={() => setAberto(true)}>Posso ajudar?</button>;
    }

    function limparConversa(){
        setMensagens([]);
        setTexto("");
    }

    return (
        <aside className="chat">
            <header>
                Assistente
                <span className="chat-acoes">
                <button type="button" className="chat-limpar" onClick={limparConversa}>Limpar</button>
                <button onClick={() => setAberto(false)} aria-label="Fechar">×</button>
                </span>
            </header>
            <div className="chat-mensagens" aria-live="polite">
                {mensagens.map((m, i) => (
                <div key={i} className={`msg ${m.role}`}>
                    <p>{m.texto}</p>
                    {/* CADA PRODUTO RECOMENDADO VIRA UM LINK PARA A PÁGINA DELE */}
                    {m.produtos?.map((p) => (
                    <Link key={p.id} to={`/detalhes-produto/${p.id}`}>
                        {p.titulo} ({p.cor}): {formatarPreco(p.preco)}
                    </Link>
                    ))}
                </div>
                ))}
                {enviando && <p>Digitando...</p>}
            </div>
            <form onSubmit={enviar}>
                <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={500} placeholder="O que você procura?" />
                <button disabled={enviando}>Enviar</button>
            </form>
        </aside>
    );
};

export default Chat;