import React, { useState, useEffect } from "react";

function Historico({ API_URL, setTela, deslogar, usuarioSessao }) {
    const baseUrl = API_URL || `http://${window.location.hostname}:3001`;

    const [proximaViagem, setProximaViagem] = useState(null);
    const [historicoRecente, setHistoricoRecente] = useState([]);
    
    const [viagemParaAvaliar, setViagemParaAvaliar] = useState(null);
    const [notaAvaliacao, setNotaAvaliacao] = useState(0);
    const [comentarioAvaliacao, setComentarioAvaliacao] = useState("");

    const [loading, setLoading] = useState(true);
    const [menuAberto, setMenuAberto] = useState(false);

    useEffect(() => {
        const carregarDadosDoBanco = async () => {
            try {
                if (!usuarioSessao || !usuarioSessao.id) {
                    if (setTela) setTela('login');
                    return;
                }

                const resAtiva = await fetch(`${baseUrl}/solicitacao-ativa/${usuarioSessao.id}`);
                const dataAtiva = await resAtiva.json();

                if (dataAtiva.ativa && dataAtiva.solicitacao) {
                    setProximaViagem({
                        solicitacao_id: dataAtiva.solicitacao.solicitacao_id,
                        motorista: dataAtiva.solicitacao.motorista_nome,
                        origem: dataAtiva.solicitacao.local,
                        detalheOrigem: `Ponto: ${dataAtiva.solicitacao.ponto_encontro}`,
                        destino: "IFSP Câmpus Bragança Paulista", 
                        horario: dataAtiva.solicitacao.horario,
                        status: dataAtiva.solicitacao.status === 'aceita' ? 'Confirmada' : 'Aguardando Motorista',
                        avatarIniciais: dataAtiva.solicitacao.motorista_nome ? dataAtiva.solicitacao.motorista_nome.substring(0, 2).toUpperCase() : "US"
                    });
                } else {
                    setProximaViagem(null);
                }

                const resHistorico = await fetch(`${baseUrl}/historico-passageiro/${usuarioSessao.id}`);
                if (resHistorico.ok) {
                    const dataHistorico = await resHistorico.json();
                    setHistoricoRecente(dataHistorico.historico || []);
                }

                const resAvaliar = await fetch(`${baseUrl}/viagem-para-avaliar/${usuarioSessao.id}`);
                if (resAvaliar.ok) {
                    const dataAvaliar = await resAvaliar.json();
                    setViagemParaAvaliar(dataAvaliar.viagem || null);
                }

            } catch (error) {
                console.error("Erro ao buscar viagens do banco de dados:", error);
            } finally {
                setLoading(false);
            }
        };

        carregarDadosDoBanco();
    }, [usuarioSessao, baseUrl, setTela]);

    const handleCancelarVaga = async () => {
        if (!proximaViagem) return;
        
        if (window.confirm("Deseja realmente cancelar sua solicitação de carona?")) {
            try {
                const response = await fetch(`${baseUrl}/cancelar-solicitacao`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ solicitacaoId: proximaViagem.solicitacao_id })
                });
                
                const result = await response.json();
                if (result.sucesso) {
                    alert("Solicitação cancelada com sucesso!");
                    setProximaViagem(null); 
                } else {
                    alert("Erro ao cancelar: " + result.message);
                }
            } catch (erro) {
                alert("Erro de conexão com o servidor.");
            }
        }
    };

    const handleEnviarAvaliacao = async () => {
        if (notaAvaliacao === 0) {
            alert("Por favor, selecione de 1 a 5 estrelas para avaliar o motorista.");
            return;
        }

        try {
            const response = await fetch(`${baseUrl}/avaliar-viagem`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    carona_id: viagemParaAvaliar.carona_id,
                    avaliador_id: usuarioSessao.id,
                    avaliado_id: viagemParaAvaliar.avaliado_id,
                    nota: notaAvaliacao,
                    comentario: comentarioAvaliacao
                })
            });

            const result = await response.json();
            if (result.sucesso) {
                alert("Avaliação enviada com sucesso! Obrigado.");
                setViagemParaAvaliar(null);
                setNotaAvaliacao(0);
                setComentarioAvaliacao("");
            } else {
                alert("Erro ao enviar avaliação: " + result.erro);
            }
        } catch (erro) {
            alert("Erro de conexão com o servidor.");
        }
    };

    const handleSair = () => {
        if (window.confirm("Tem certeza que deseja sair da sua conta?")) {
            if (deslogar) deslogar();
            else if (setTela) setTela('login');
        }
    };

    if (loading) {
        return <div style={{ textAlign: 'center', marginTop: '50px' }}>Carregando suas viagens...</div>;
    }

    return (
        <div className="pagina-caronas">
             <nav className="navbar">
                <div className="logo-container">
                    <div className="icone-carro" onClick={() => setMenuAberto(!menuAberto)}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>
                    </div>
                    <div>
                        <h1>Beep Beep IF</h1>
                        <p>IFSP Câmpus Bragança Paulista</p>
                    </div>
                </div>
                <nav className={`nav-links ${menuAberto ? 'aberto' : ''}`}>
                    <a style={{cursor: 'pointer'}} onClick={(e) => { e.preventDefault(); setMenuAberto(false); if(setTela) setTela('buscarCarona'); }}>Buscar Carona</a>
                    {usuarioSessao?.perfil !== 'passageiro' && (
                        <a style={{cursor: 'pointer'}} onClick={(e) => { e.preventDefault(); setMenuAberto(false); if(setTela) setTela('motorista'); }}>Oferecer Carona</a>
                    )}
                    
                    <a href="#inicio" className="ativo" onClick={(e) => e.preventDefault()}>Minhas Viagens</a>
                </nav>
                <div>
                    <a onClick={handleSair} className="nav-acoes" style={{cursor: 'pointer'}}>
                        <p>Sair</p>
                        <div className="icone-perfil"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>
                    </a>
                </div>
            </nav>

            <main className="conteudo-principal layout-motorista" id="inicio">
                <div className="badge-campus">
                    <span className="ponto-verde circular"></span> MOBILIDADE ACADÊMICA
                </div>
                
                <div className="cabecalho-motorista">
                    <div>
                        <h2>Minhas Viagens</h2>
                        <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>
                            Acompanhe suas caronas agendadas e histórico
                        </p>
                    </div>
                </div>

                <div className="grid-motorista">
                    <div className="coluna-esquerda" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                        
                        {proximaViagem ? (
                            <section>
                                <div className="card-header">
                                    <h3>🚘 Próxima Viagem</h3>
                                    <span className="badge-novos">{proximaViagem.status}</span>
                                </div>
                                
                                <div className="card-secao" style={{ padding: '24px' }}>
                                    <div className="pedido-header" style={{ marginBottom: '24px', alignItems: 'center' }}>
                                        <div className="avatar-img" style={{ width: '56px', height: '56px' }}>
                                            {proximaViagem.avatarIniciais}
                                        </div>
                                        <div className="pedido-info">
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <strong style={{ fontSize: '18px' }}>{proximaViagem.motorista}</strong>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rota-timeline">
                                        <div className="timeline-item">
                                            <div className="timeline-dot borda-verde"></div>
                                            <div className="timeline-conteudo">
                                                <div className="timeline-linha-topo">
                                                    <strong>{proximaViagem.origem}</strong>
                                                    <span className="texto-verde-destaque">{proximaViagem.horario}</span>
                                                </div>
                                                <p>{proximaViagem.detalheOrigem}</p>
                                            </div>
                                        </div>
                                        <div className="timeline-linha-vertical"></div>
                                        <div className="timeline-item">
                                            <div className="timeline-dot preenchido-verde"></div>
                                            <div className="timeline-conteudo">
                                                <div className="timeline-linha-topo">
                                                    <strong>{proximaViagem.destino}</strong>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="botoes-agendada" style={{ marginTop: '24px' }}>
                                        <button 
                                            className="btn-concluir btn-cancelar-vaga" 
                                            style={{ flex: 1, cursor: 'pointer' }}
                                            onClick={handleCancelarVaga}
                                        >
                                            ❌ Cancelar vaga
                                        </button>
                                    </div>
                                </div>
                            </section>
                        ) : (
                            <section className="card-secao" style={{ padding: '24px', textAlign: 'center' }}>
                                <p style={{ color: '#6B7280' }}>Você não tem nenhuma viagem agendada no momento.</p>
                                <button className="btn-iniciar" style={{ marginTop: '16px' }} onClick={() => setTela && setTela('buscarCarona')}>
                                    Buscar Caronas
                                </button>
                            </section>
                        )}
                        {viagemParaAvaliar && (
                            <section>
                                <div className="card-header">
                                    <h3>📝 Avaliar Viagem Concluída</h3>
                                </div>
                                <div className="card-secao" style={{ padding: '24px' }}>
                                    <div className="pedido-header" style={{ marginBottom: '16px', alignItems: 'center' }}>
                                        <div className="avatar-img">
                                            {viagemParaAvaliar.motorista_nome.substring(0, 2).toUpperCase()}
                                        </div>
                                        <div className="pedido-info">
                                            <strong style={{ fontSize: '16px' }}>Como foi sua carona com {viagemParaAvaliar.motorista_nome}?</strong>
                                            <p>Avalie o motorista para fortalecer a comunidade.</p>
                                        </div>
                                    </div>
                                    
                                    <div className="form-grupo">
                                        <label>Sua nota de 1 a 5 estrelas:</label>
                                        <div className="estrelas-avaliacao" style={{ fontSize: '28px', cursor: 'pointer' }}>
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <span 
                                                    key={star} 
                                                    onClick={() => setNotaAvaliacao(star)}
                                                    style={{ 
                                                        color: star <= notaAvaliacao ? '#F59E0B' : '#E5E7EB',
                                                        transition: 'color 0.2s',
                                                        marginRight: '4px'
                                                    }}
                                                >
                                                    ★
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="form-grupo" style={{ marginTop: '16px' }}>
                                        <label>Comentário (opcional):</label>
                                        <textarea 
                                            className="textarea-estilizado" 
                                            placeholder="Ex: Ótima viagem, motorista pontual!"
                                            rows="3"
                                            value={comentarioAvaliacao}
                                            onChange={(e) => setComentarioAvaliacao(e.target.value)}
                                            style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #D1D5DB', marginTop: '8px', fontFamily: 'inherit' }}
                                        ></textarea>
                                    </div>

                                    <button 
                                        className="btn-iniciar" 
                                        style={{ width: '100%', marginTop: '16px', cursor: 'pointer' }}
                                        onClick={handleEnviarAvaliacao}
                                    >
                                        Enviar Avaliação
                                    </button>
                                </div>
                            </section>
                        )}
                    </div>
                    <div className="coluna-direita">
                        <div className="card-header border-bottom">
                            <h3>Histórico Recente</h3>
                            <span className="texto-atualizacao">Últimos dias</span>
                        </div>

                        <div className="lista-pedidos" style={{ background: '#FFFFFF', padding: '16px', borderRadius: '16px', border: '1px solid #E5E7EB' }}>
                            {historicoRecente.length > 0 ? (
                                historicoRecente.map((viagem) => (
                                    <div key={viagem.id} className="item-historico">
                                        <div className="linha-destaque" style={{ marginBottom: '4px' }}>
                                            <span className="texto-muted" style={{ fontSize: '12px' }}>{viagem.data}</span>
                                            <span className={`badge-status ${viagem.status === 'Concluída' ? 'badge-realizada' : 'badge-cancelada'}`}>
                                                {viagem.status}
                                            </span>
                                        </div>
                                        <strong style={{ fontSize: '14px', display: 'block', marginBottom: '4px' }}>
                                            {viagem.origem} → {viagem.destino}
                                        </strong>
                                        <div style={{ fontSize: '13px', color: '#6B7280', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            👤 Motorista: {viagem.motorista}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p style={{ textAlign: 'center', color: '#6B7280', fontSize: '14px' }}>Nenhum histórico encontrado.</p>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default Historico;