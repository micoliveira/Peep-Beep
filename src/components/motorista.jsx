import React, { useState, useEffect } from "react";

function Motorista({ API_URL, setTela, usuarioSessao, deslogar }) {
    const baseUrl = API_URL || `http://${window.location.hostname}:3001`;
    const [menuAberto, setMenuAberto] = useState(false);
    const [loading, setLoading] = useState(true);
    
    const [localSaida, setLocalSaida] = useState("");
    const [vagas, setVagas] = useState(3);
    const [horario, setHorario] = useState("06:45");
    const [diasSelecionados, setDiasSelecionados] = useState(["Seg", "Ter", "Qua", "Qui", "Sex"]);
    
    const [veiculos, setVeiculos] = useState([]);
    const [veiculoSelecionado, setVeiculoSelecionado] = useState(null);
    const [modoVeiculo, setModoVeiculo] = useState('resumo'); // 'resumo', 'lista', 'novo'
    const [novoVeiculo, setNovoVeiculo] = useState({ modelo: '', placa: '', cor: '' });

    const [caronaAtiva, setCaronaAtiva] = useState(null);
    const [pedidos, setPedidos] = useState([]);

    useEffect(() => {
        if (usuarioSessao?.id) {
            carregarMinhaCarona();
            carregarVeiculos();
        }
    }, [usuarioSessao]);

    // mostrar os carros do usuario
    const carregarVeiculos = async () => {
        try {
            const res = await fetch(`${baseUrl}/veiculos/${usuarioSessao.id}`);
            const data = await res.json();
            if (data.sucesso) {
                setVeiculos(data.veiculos);
                if (data.veiculos.length > 0) {
                    setVeiculoSelecionado(data.veiculos[0]); 
                }
            }
        } catch (err) {
            console.error("Erro ao buscar veículos:", err);
        }
    };

    const handleAdicionarVeiculo = async () => {
        if (!usuarioSessao || !usuarioSessao.id) {
            alert("Erro: O sistema perdeu os dados do seu login. Por favor, faça login novamente.");
            console.error("Variável usuarioSessao está indefinida.");
            return;
        }

        if (!novoVeiculo.modelo || !novoVeiculo.placa) {
            return alert("Preencha modelo e placa.");
        }
        
        try {
            const res = await fetch(`${baseUrl}/veiculos`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...novoVeiculo, idUsuario: usuarioSessao.id }) 
            });
            
            const data = await res.json();
            
            if (data.sucesso) {
                alert("Veículo cadastrado!");
                setNovoVeiculo({ modelo: '', placa: '', cor: '' });
                setModoVeiculo('resumo');
                carregarVeiculos(); // Recarrega a lista
            } else {
                alert("Erro no Banco de Dados: " + (data.erro?.sqlMessage || JSON.stringify(data.erro)));
                console.error("Erro detalhado do backend:", data.erro);
            }
        } catch (err) {
            console.error("Erro no fetch:", err);
            alert("Erro na comunicação com o servidor.");
        }
    };

    const carregarMinhaCarona = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${baseUrl}/carona-motorista/${usuarioSessao.id}`);
            const data = await res.json();
            if (data.sucesso && data.carona) {
                setCaronaAtiva(data.carona);
                carregarPedidos(data.carona.id);
            } else {
                setCaronaAtiva(null);
            }
        } catch (err) {
            console.error("Erro ao carregar carona");
        } finally {
            setLoading(false);
        }
    };

    const carregarPedidos = async (caronaId) => {
        try {
            const res = await fetch(`${baseUrl}/pedidos-carona/${caronaId}`);
            const data = await res.json();
            if (data.sucesso) setPedidos(data.pedidos);
        } catch (err) {
            console.error("Erro ao carregar pedidos");
        }
    };

    const handlePublicarCarona = async () => {
        if (!localSaida) return alert("Digite o ponto de saída.");
        if (!veiculoSelecionado) return alert("Selecione um veículo válido.");

        const dataHoje = new Date().toLocaleDateString('en-CA'); 
        const dataHoraFormatada = `${dataHoje} ${horario}:00`;

        try {
            const res = await fetch(`${baseUrl}/publicar-carona`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                    idMotorista: usuarioSessao.id,
                    idVeiculo: veiculoSelecionado.id,
                    horario: dataHoraFormatada, 
                    vagas: vagas,
                    localSaida: localSaida,
                    destino: "IFSP Câmpus Bragança Paulista"
                })
            });
            const data = await res.json();

            if (data.sucesso) {
                alert("Carona publicada! Já está visível na tela de Buscar Caronas.");
                setLocalSaida("");
                carregarMinhaCarona();
            } else {
                alert("Erro ao publicar carona.");
            }
        } catch (err) {
            alert("Erro na comunicação com o servidor.");
        }
    };

   const handleAlterarStatusCarona = async (statusNovo) => {
        const mensagem = statusNovo === 'em_andamento' ? 'iniciar' : 'concluir';
        if (!window.confirm(`Deseja realmente ${mensagem} esta viagem?`)) return;

        try {
            const res = await fetch(`${baseUrl}/atualizar-status-carona`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ idCarona: caronaAtiva.id, status: statusNovo })
            });
            const data = await res.json();
            
            if (data.sucesso) {
                alert(`Viagem marcada como: ${statusNovo.replace('_', ' ')}!`);
                carregarMinhaCarona(); 
            } else {
                alert("Erro ao atualizar o status da viagem.");
            }
        } catch (err) {
            alert("Erro na comunicação com o servidor.");
        }
    };

    const handleResponderPedido = async (idPedido, acao) => {
        try {
            const res = await fetch(`${baseUrl}/responder-pedido`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ idPedido, acao })
            });
            const data = await res.json();
            if (data.sucesso) {
                alert(`Pedido ${acao === 'aceitar' ? 'aceito' : 'recusado'}!`);
                setPedidos(pedidos.filter(p => p.id !== idPedido));
                if (acao === 'aceitar') carregarMinhaCarona();
            }
        } catch (err) {
            alert("Erro ao responder.");
        }
    };
    const handleSair = () => {
        if (window.confirm("Tem certeza que deseja sair da sua conta?")) {
            if (deslogar) deslogar();
            else setTela('login');
        }
    };
    const toggleDia = (dia) => {
        setDiasSelecionados(prev => prev.includes(dia) ? prev.filter(d => d !== dia) : [...prev, dia]);
    };
    const alterarVagas = (incremento) => setVagas(prev => Math.max(1, Math.min(7, prev + incremento)));

    return (
        <div className="pagina-caronas pagina-motorista">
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
                        <a href="#inicio" className="ativo" onClick={(e) => e.preventDefault()}>Oferecer Carona</a>
                    )}
                    
                    <a style={{cursor: 'pointer'}} onClick={(e) => { e.preventDefault(); setMenuAberto(false); if(setTela) setTela('historico'); }}>Minhas Viagens</a>
                </nav>
                <div>
                    <a onClick={handleSair} className="nav-acoes">
                        <p>Sair</p>
                        <div className="icone-perfil"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>
                    </a>
                </div>
            </nav>

            <main className="conteudo-principal layout-motorista" id="inicio">
                <span className="badge-campus"><span className="ponto-verde"></span> Motorista Verificado</span>
                <div className="hero-section esconder-mobile">
                    <h2>Oferecer Carona</h2>
                    <p>Compartilhe seu trajeto com colegas do câmpus</p>
                </div>
                <div className="grid-motorista">
                    <section className="coluna-form">
                        <div className="card-secao">
                            <div className="card-header">
                                <h3>🚗 Dados da sua rota</h3>
                            </div>
                            <div className="box-veiculo">
                                {modoVeiculo === 'resumo' && (
                                    <>
                                        <div className="veiculo-detalhe">
                                            <span>VEÍCULO SELECIONADO</span>
                                            <strong>{veiculoSelecionado ? `${veiculoSelecionado.modelo} (${veiculoSelecionado.cor}) - Placa: ${veiculoSelecionado.placa}` : 'Nenhum veículo selecionado'}</strong>
                                        </div>
                                        <button className="btn-trocar" onClick={() => setModoVeiculo('lista')}>Trocar ⇄</button>
                                    </>
                                )}
                                
                                {modoVeiculo === 'lista' && (
                                    <div className="veiculo-opcoes" style={{width: '100%'}}>
                                        <h4 style={{margin: '0 0 10px 0', fontSize: '14px'}}>Selecione um veículo:</h4>
                                        {veiculos.map(v => (
                                            <div key={v.id} className="item-veiculo" onClick={() => { setVeiculoSelecionado(v); setModoVeiculo('resumo'); }}>
                                                {v.modelo} ({v.cor}) - {v.placa}
                                            </div>
                                        ))}
                                        <button className="btn-secundario-sm" onClick={() => setModoVeiculo('novo')}>+ Adicionar Novo</button>
                                        <button className="btn-secundario-sm ms-2" onClick={() => setModoVeiculo('resumo')}>Cancelar</button>
                                    </div>
                                )}

                                {modoVeiculo === 'novo' && (
                                    <div className="veiculo-opcoes form-novo-veiculo" style={{width: '100%'}}>
                                        <input type="text" placeholder="Modelo (Ex: Onix, Gol)" value={novoVeiculo.modelo} onChange={e => setNovoVeiculo({...novoVeiculo, modelo: e.target.value})} />
                                        <input type="text" placeholder="Placa (Ex: ABC1D23)" value={novoVeiculo.placa} onChange={e => setNovoVeiculo({...novoVeiculo, placa: e.target.value})} />
                                        <input type="text" placeholder="Cor (Ex: Prata)" value={novoVeiculo.cor} onChange={e => setNovoVeiculo({...novoVeiculo, cor: e.target.value})} />
                                        <div style={{display: 'flex', gap: '8px', marginTop: '8px'}}>
                                            <button className="btn-acao-sm" onClick={handleAdicionarVeiculo}>Salvar</button>
                                            <button className="btn-secundario-sm" onClick={() => setModoVeiculo('lista')}>Voltar</button>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="form-grupo">
                                <label><span className="ponto-verde circular"></span> Ponto de Saída</label>
                                <div className="input-falso input-verdadeiro">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                                    <input 
                                        type="text" 
                                        placeholder="Ex: Av. Antônio Pires Pimentel, Centro"
                                        value={localSaida}
                                        onChange={(e) => setLocalSaida(e.target.value)}
                                        className="input-sem-borda"
                                    />
                                </div>
                            </div>

                            <div className="form-grupo">
                                <label><span className="ponto-verde circular" style={{background:'transparent', border:'2px solid #10B981'}}></span> Destino Acadêmico</label>
                                <div className="input-falso ativo">
                                    <strong>IFSP Câmpus Bragança Paulista</strong>
                                    <span className="badge-fixo">Fixo</span>
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-grupo w-50">
                                    <label>⏱ Horário de Saída</label>
                                    <input className="input-estilizado" type="time" value={horario} onChange={(e) => setHorario(e.target.value)} />
                                </div>
                                <div className="form-grupo w-50">
                                    <label>👥 Vagas</label>
                                    <div className="controle-vagas vagas-botoes">
                                        <button onClick={() => alterarVagas(-1)}>-</button>
                                        <strong>{vagas}</strong>
                                        <button onClick={() => alterarVagas(1)}>+</button>
                                    </div>
                                </div>
                            </div>

                            <button className="btn-publicar" onClick={handlePublicarCarona}>Publicar Carona</button>
                        </div>
                    </section>
                    <section className="coluna-gerenciamento">
                        {caronaAtiva ? (
                            <div className="card-secao">
                                <div className="card-header border-bottom">
                                    <span className="titulo-status"><span className="ponto-verde circular"></span> Carona Agendada</span>
                                    <span className="badge-saida">Saída {caronaAtiva.horario}</span>
                                </div>
                                <div className="info-agendada">
                                    <div className="linha-destaque">
                                        <strong>{caronaAtiva.localSaida || "Centro"} ➔ IFSP</strong>
                                        <span className="ocupacao-verde">{caronaAtiva.vagasOcupadas || 0}/{caronaAtiva.vagas} Ocupadas</span>
                                    </div>
                                    <p className="texto-passageiros">
                                        Passageiros confirmados: {caronaAtiva.passageirosConfirmados?.length > 0 ? caronaAtiva.passageirosConfirmados.join(', ') : "Nenhum ainda"}
                                    </p>
                                    <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
                                        <button 
                                            onClick={() => handleAlterarStatusCarona('em_andamento')} 
                                            disabled={caronaAtiva.status === 'em_andamento' || caronaAtiva.status === 'concluida'}
                                            style={{ 
                                                flex: 1, 
                                                backgroundColor: (caronaAtiva.status === 'em_andamento' || caronaAtiva.status === 'concluida') ? '#E5E7EB' : '#10B981', 
                                                color: (caronaAtiva.status === 'em_andamento' || caronaAtiva.status === 'concluida') ? '#9CA3AF' : 'white', 
                                                padding: '10px', 
                                                borderRadius: '8px', 
                                                border: 'none', 
                                                cursor: (caronaAtiva.status === 'em_andamento' || caronaAtiva.status === 'concluida') ? 'not-allowed' : 'pointer', 
                                                fontWeight: 'bold', 
                                                display: 'flex', 
                                                justifyContent: 'center', 
                                                alignItems: 'center', 
                                                gap: '5px' 
                                            }}>
                                            ▶ Iniciar Viagem
                                        </button>
                                        <button 
                                            onClick={() => handleAlterarStatusCarona('concluida')} 
                                            disabled={caronaAtiva.status === 'agendada' || caronaAtiva.status === 'concluida' || !caronaAtiva.status}
                                            style={{ 
                                                flex: 1, 
                                                backgroundColor: caronaAtiva.status === 'em_andamento' ? '#10B981' : '#F3F4F6', 
                                                color: caronaAtiva.status === 'em_andamento' ? 'white' : '#9CA3AF', 
                                                padding: '10px', 
                                                borderRadius: '8px', 
                                                border: 'none', 
                                                cursor: (caronaAtiva.status === 'agendada' || caronaAtiva.status === 'concluida' || !caronaAtiva.status) ? 'not-allowed' : 'pointer', 
                                                fontWeight: 'bold', 
                                                display: 'flex', 
                                                justifyContent: 'center', 
                                                alignItems: 'center', 
                                                gap: '5px' 
                                            }}>
                                            ✓ Concluir
                                        </button>

                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="card-secao" style={{ textAlign: 'center', padding: '2rem', color: '#6B7280' }}>
                                <p>Você não possui nenhuma carona ativa no momento.</p>
                            </div>
                        )}

                        <div className="card-secao mt-16">
                            <div className="card-header border-bottom">
                                <h3>📍 Pedidos Recebidos</h3>
                            </div>
                            <div className="lista-pedidos">
                                {pedidos.length === 0 ? <p className="texto-vazio">Nenhum pedido no momento.</p> : (
                                    pedidos.map(pedido => (
                                        <div className="card-pedido" key={pedido.id}>
                                            <div className="pedido-info">
                                                <strong>{pedido.nome}</strong>
                                                <p>Solicitou vaga em: {pedido.pontoEncontro}</p>
                                            </div>
                                            <div className="botoes-acao" style={{marginTop: '10px'}}>
                                                <button className="btn-aceitar" onClick={() => handleResponderPedido(pedido.id, 'aceitar')}>✓ Aceitar</button>
                                                <button className="btn-recusar" onClick={() => handleResponderPedido(pedido.id, 'recusar')}>✕ Recusar</button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
}

export default Motorista;