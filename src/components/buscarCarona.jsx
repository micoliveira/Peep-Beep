import React, { useState, useEffect } from "react";

function BuscarCarona({ API_URL, setTela, setItemEdicao, usuarioSessao, deslogar }) {
    const baseUrl = API_URL || `http://${window.location.hostname}:3001`;

    const [bairro, setBairro] = useState('Todos');
    const [opcoesBairros, setOpcoesBairros] = useState([]);
    const [caronasDisponiveis, setCaronasDisponiveis] = useState([]);
    const [solicitacaoAtiva, setSolicitacaoAtiva] = useState(null);
    const [loading, setLoading] = useState(true);

    //  controle de exibição do menu mobile
    const [menuAberto, setMenuAberto] = useState(false);

    useEffect(() => {
        carregarFiltros();
        carregarCaronas();
        if (usuarioSessao?.id) {
            verificarSolicitacaoAtiva();
        }
    }, [usuarioSessao]);

    const carregarFiltros = async () => {
        try {
            const res = await fetch(`${baseUrl}/filtros-caronas`);
            const data = await res.json();
            if (data.bairros) setOpcoesBairros(data.bairros);
        } catch (err) {
            console.error("Erro ao carregar opções de filtros:", err);
        }
    };

    const carregarCaronas = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (bairro !== 'Todos') params.append('bairro', bairro);

            const res = await fetch(`${baseUrl}/caronas?${params.toString()}`);
            const data = await res.json();
            if (Array.isArray(data)) setCaronasDisponiveis(data);
            else setCaronasDisponiveis([]);
        } catch (err) {
            console.error("Erro ao carregar caronas:", err);
        } finally {
            setLoading(false);
        }
    };

    const verificarSolicitacaoAtiva = async () => {
        try {
            const res = await fetch(`${baseUrl}/solicitacao-ativa/${usuarioSessao.id}`);
            const data = await res.json();
            if (data.ativa) setSolicitacaoAtiva(data.solicitacao);
            else setSolicitacaoAtiva(null);
        } catch (err) {
            console.error("Erro ao verificar solicitação:", err);
        }
    };

    const handleSolicitar = async (carona) => {
        if (!usuarioSessao?.id) {
            alert("Sessão inválida. Faça login novamente.");
            return;
        }

        try {
            const res = await fetch(`${baseUrl}/solicitar-carona`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                    idCarona: carona.id, 
                    idPassageiro: usuarioSessao.id,
                    pontoEncontro: carona.local
                })
            });
            const data = await res.json();

            if (data.sucesso) {
                alert("Solicitação enviada com sucesso!");
                setSolicitacaoAtiva({
                    solicitacao_id: data.idSolicitacao,
                    motorista_nome: carona.nome,
                    horario: carona.horario,
                    local: carona.local,
                    ponto_encontro: carona.local
                });
            } else {
                alert(data.message || "Não foi possível solicitar.");
            }
        } catch (err) {
            alert("Erro ao comunicar com o servidor.");
        }
    };

    const handleCancelarSolicitacao = async () => {
        if (!solicitacaoAtiva) return;

        if (!window.confirm("Deseja realmente cancelar esta solicitação de carona?")) return;

        try {
            const res = await fetch(`${baseUrl}/cancelar-solicitacao`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ solicitacaoId: solicitacaoAtiva.solicitacao_id })
            });
            const data = await res.json();

            if (data.sucesso) {
                setSolicitacaoAtiva(null);
                alert("Solicitação cancelada com sucesso!");
            } else {
                alert("Erro ao cancelar solicitação.");
            }
        } catch (err) {
            alert("Erro na comunicação com o servidor.");
        }
    };

    const handleSair = () => {
        if (window.confirm("Tem certeza que deseja sair da sua conta?")) {
            if (deslogar) deslogar();
            else setTela('login');
        }
    };

    return (
        <div className="pagina-caronas">
            <nav className="navbar">
                <div className="logo-container">
                    <div 
                        className="icone-carro" 
                        onClick={() => setMenuAberto(!menuAberto)} 
                        style={{ cursor: 'pointer' }}
                        title="Abrir Menu"
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>
                    </div>
                    <div>
                        <h1>Beep Beep IF</h1>
                        <p>IFSP Câmpus Bragança Paulista</p>
                    </div>
                </div>
                <nav className={`nav-links ${menuAberto ? 'aberto' : ''}`}>
                    <a href="#inicio" className="ativo" onClick={() => { setMenuAberto(false); if(setTela) setTela('buscarCarona'); }}>Buscar Carona</a>
                    {usuarioSessao?.perfil !== 'passageiro' && (
                        <a style={{cursor: 'pointer'}} onClick={(e) => { e.preventDefault(); setMenuAberto(false); if(setTela) setTela('motorista'); }}>Oferecer Carona</a>
                    )}
                    
                    <a style={{cursor: 'pointer'}} onClick={(e) => { e.preventDefault(); setMenuAberto(false); if(setTela) setTela('historico'); }}>Minhas Viagens</a>
                </nav>

                <div>
                    <a onClick={handleSair} className="nav-acoes">
                        <p >Sair</p>
                        <div className="icone-perfil">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                        </div>
                    </a>
                </div>
            </nav>

            <main className="conteudo-principal" style={{'margin-top': '2.5rem'}} id="inicio">
                <span className="badge-campus"><span className="ponto-verde"></span> IFSP CÂMPUS BRAGANÇA PAULISTA</span>
                <div className="hero-section esconder-mobile">
                    <h2>Encontre sua carona para hoje</h2>
                    <p>Conecte-se com alunos e servidores para compartilhar viagens com segurança.</p>
                </div>

                {solicitacaoAtiva && (
                    <div className="alerta-solicitacao">
                        <div className="alerta-icone">⏳</div>
                        <div className="alerta-conteudo">
                            <span className="status-badge"><span className="ponto-laranja"></span> Solicitação enviada</span>
                            <h4>Carona com {solicitacaoAtiva.motorista_nome}</h4>
                            <p>Partida às {solicitacaoAtiva.horario} de {solicitacaoAtiva.local} • Aguardando confirmação do(a) motorista</p>
                        </div>
                        <button className="btn-cancelar" onClick={handleCancelarSolicitacao}>✕ Cancelar</button>
                    </div>
                )}

                <div className="barra-busca">
                    <div className="campo-busca">
                        <label>Bairro de Origem</label>
                        <div className="input-com-icone">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                            <select value={bairro} onChange={(e) => setBairro(e.target.value)}>
                                <option value="Todos">Todos os Bairros</option>
                                {opcoesBairros.map((b, index) => (
                                    <option key={index} value={b}>{b}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <button className="btn-buscar" onClick={carregarCaronas}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                        <span className="esconder-mobile">Buscar</span>
                    </button>
                </div>

                <div className="lista-cabecalho">
                    <div className="lista-titulo">
                        <h3>Caronas Disponíveis</h3>
                        <span className="contador-badge">{caronasDisponiveis.length} encontradas</span>
                    </div>
                    <span className="texto-atualizacao esconder-mobile">Atualizado agora</span>
                </div>

                <div className="lista-caronas">
                    {loading ? (
                        <p style={{ textAlign: 'center', padding: '2rem', color: '#6B7280' }}>Carregando caronas...</p>
                    ) : caronasDisponiveis.length === 0 ? (
                        <p style={{ textAlign: 'center', padding: '2rem', color: '#6B7280' }}>Nenhuma carona encontrada no momento.</p>
                    ) : (
                        caronasDisponiveis.map((carona) => (
                            <div className="carona-card" key={carona.id}>
                                <div className="avatar" style={{ backgroundColor: '#10B981' }}>
                                    {carona.nome ? carona.nome.substring(0, 2).toUpperCase() : 'US'}
                                </div>
                                
                                <div className="carona-info">
                                    <div className="info-header">
                                        <h4>{carona.nome}</h4>
                                    </div>
                                    
                                    <div className="info-detalhes">
                                        <div className="detalhe-item">
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                                            <strong>Saída às {carona.horario}</strong> • {carona.local}
                                        </div>
                                        <div className="detalhe-item">
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                                            {carona.carro || 'Veículo não informado'}
                                            <span className="vagas-livres">
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                                                {carona.vagas} vagas disponíveis
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <button className="btn-solicitar" onClick={() => handleSolicitar(carona)}>
                                    Solicitar Carona
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </main>

            <footer className="footer-site">
                <div className="footer-logo">
                    <strong>Beep Beep IF</strong>
                    <span>Câmpus Bragança Paulista</span>
                </div>
                <div className="footer-links">
                    <span className="ponto-verde"></span> Sistema Operacional
                </div>
            </footer>
        </div>
    );
}

export default BuscarCarona;