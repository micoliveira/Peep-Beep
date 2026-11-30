import { useEffect, useState } from 'react';
import Login from './components/login';
import Historico from './components/historico';
import Motorista from './components/motorista';
import BuscarCarona from './components/buscarCarona';
import './App.css';

const API_URL = `http://${window.location.hostname}:3001`;
const TEMPO_LIMITE = 100 * 60 * 1000;

function App() {

  const checarSessao = () => { 
    const expiraEm = Number(localStorage.getItem('sessao_expira'));
    if (expiraEm && (!Number.isFinite(expiraEm) || Date.now() > expiraEm)) {
      localStorage.removeItem('usuario_logado');
      localStorage.removeItem('dados_sessao');
      localStorage.removeItem('ultima_tela');
      localStorage.removeItem('sessao_expira');
      return false;
    }
    return true;
  };

  
  const [logado, setLogado] = useState(() => {
    if (!checarSessao()) return false;
    return localStorage.getItem('usuario_logado') === 'true';
  });

  
  const [usuarioSessao, setUsuarioSessao] = useState(() => {
    const dadosSalvos = localStorage.getItem('dados_sessao');
    if (!checarSessao()) return null;
    if (!dadosSalvos) return null;

    try {
      return JSON.parse(dadosSalvos);
    } catch (erro) {
      localStorage.removeItem('dados_sessao');
      localStorage.removeItem('usuario_logado');
      localStorage.removeItem('ultima_tela');
      localStorage.removeItem('sessao_expira');
      return null;
    }
  });

// Ficar na Tela
  const [tela, setTela] = useState(() => {
    if (!checarSessao()) return 'login';
    return localStorage.getItem('ultima_tela') || 'login';
  });
  const [itemEdicao, setItemEdicao] = useState(null);

  useEffect(() => {
    if (logado) {
      localStorage.setItem('ultima_tela', tela);
      localStorage.setItem('usuario_logado', 'true');
      if (usuarioSessao) {
        localStorage.setItem(
          'dados_sessao',
          JSON.stringify(usuarioSessao)
        );
      }
      localStorage.setItem('sessao_expira', Date.now() + TEMPO_LIMITE);
    }
  }, [tela, logado, usuarioSessao]);

  useEffect(() => {
    let timeoutId;

    function resetarTempo() {
      if (!logado) return;
      localStorage.setItem('sessao_expira', Date.now() + TEMPO_LIMITE);
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        deslogar();
        alert(
          'Sua sessão expirou por inatividade de 5 minutos. ' +
          'Por favor, faça login novamente.'
        );
      }, TEMPO_LIMITE);
    }

    if (logado) {
      resetarTempo();
      window.addEventListener('click', resetarTempo);
      window.addEventListener('keydown', resetarTempo);
    }

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('click', resetarTempo);
      window.removeEventListener('keydown', resetarTempo);
    };
  }, [logado]);

  function deslogar() {
    setLogado(false);
    setUsuarioSessao(null);
    setItemEdicao(null);

    localStorage.removeItem('usuario_logado');
    localStorage.removeItem('dados_sessao');
    localStorage.removeItem('ultima_tela');
    localStorage.removeItem('sessao_expira');
    setTela('login');
  }

  if (!logado) {
    return (
      <Login
        API_URL={API_URL}
        setLogado={(valor) => {
          setLogado(valor);
          if (valor === true) {
            setTela('buscarCarona'); 
          }
        }}
        setTela={setTela}
        setUsuarioSessao={setUsuarioSessao}
      />
    );
  }
  switch (tela) {
    case 'login': return (<Login API_URL={API_URL} setTela={setTela} setUsuarioSessao={setUsuarioSessao} deslogar={deslogar} />);
    case 'historico': return (<Historico API_URL={API_URL} setTela={setTela} setItemEdicao={setItemEdicao} usuarioSessao={usuarioSessao} deslogar={deslogar} />);
    case 'motorista': 
        if (usuarioSessao?.perfil === 'passageiro') {
            return (<BuscarCarona API_URL={API_URL} setTela={setTela} setItemEdicao={setItemEdicao} usuarioSessao={usuarioSessao} deslogar={deslogar} />);
        }
        return (<Motorista API_URL={API_URL} setTela={setTela} itemEdicao={itemEdicao} usuarioSessao={usuarioSessao} deslogar={deslogar} />); 
    case 'buscarCarona': return (<BuscarCarona API_URL={API_URL} setTela={setTela} setItemEdicao={setItemEdicao} usuarioSessao={usuarioSessao} deslogar={deslogar} />);
    default: return (<Login API_URL={API_URL} setTela={setTela} setUsuarioSessao={setUsuarioSessao} deslogar={deslogar} />);
  }
}

export default App;