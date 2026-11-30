import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import logo from '../assets/Logo_Beep_Beep_IF.png';

function Login({ setLogado, setTela, API_URL, setUsuarioSessao }) {
    const baseUrl = API_URL || `http://${window.location.hostname}:3001`;

    const [lembrarAcesso, setLembrarAcesso] = useState(false);
    const [prontuario, setProntuario] = useState('');
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [abaAtiva, setAbaAtiva] = useState('entrar');
    const [mostrarSenha, setMostrarSenha] = useState(false);

    useEffect(() => {
        const loginSalvo = localStorage.getItem('beepbeep_login_salvo');
        if (loginSalvo) {
            setProntuario(loginSalvo); 
            setLembrarAcesso(true);    
        }
    }, []);

    const toggleSenha = () => setMostrarSenha(!mostrarSenha);

    const handleLembrarChange = (e) => {
        const marcado = e.target.checked;
        setLembrarAcesso(marcado);
        if (!marcado) {
            localStorage.removeItem('beepbeep_login_salvo');
        }
    };

    const { 
        register: registerCadastro, 
        handleSubmit: handleSubmitCadastro, 
        formState: { errors: errorsCadastro }, 
        reset: resetCadastro, 
        watch 
    } = useForm({
        defaultValues: {
            perfil: 'motorista'
        }
    });

    const perfilSelecionado = watch("perfil");

    const mudarAba = (novaAba) => {
        setAbaAtiva(novaAba);
        setMostrarSenha(false); 
        
        setSenha('');
        setEmail('');
        
        if (novaAba === 'entrar') {
            const loginSalvo = localStorage.getItem('beepbeep_login_salvo');
            if (loginSalvo) {
                setProntuario(loginSalvo);
                setLembrarAcesso(true);
            } else {
                setProntuario('');
                setLembrarAcesso(false);
            }
        } else {
            setProntuario('');
        }

        if (novaAba === 'cadastro') {
            resetCadastro();
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch(`${baseUrl}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ login: prontuario, senha }),
            });
            const data = await response.json();
            if (response.ok && data.sucesso) {
                if (lembrarAcesso) {
                    localStorage.setItem('beepbeep_login_salvo', prontuario);
                } else {
                    localStorage.removeItem('beepbeep_login_salvo');
                }
                if (setUsuarioSessao) {
                    setUsuarioSessao(data.usuario); 
                    localStorage.setItem('usuarioSessao', JSON.stringify(data.usuario));
                }
                if (setLogado) setLogado(true);
                if (setTela) setTela('buscarCarona');
            } else {
                alert(data.message || "Prontuário/E-mail ou senha inválidos.");
            }
        } catch (error) {
            console.error("Erro ao fazer login:", error);
            alert("Erro ao conectar com o servidor.");
        }
    };

    const onSubmitCadastro = async (dataForm) => {
        if (dataForm.perfil === 'motorista' && (!dataForm.cnh || dataForm.cnh.replace(/[^\d]/g, '').length !== 11)) {
            alert("Por favor, digite os 11 números da CNH.");
            return;
        }

        try {
            const response = await fetch(`${baseUrl}/cadastro`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(dataForm), 
            });

            const data = await response.json();

            if (response.ok && data.sucesso) {
                alert(data.message);
                resetCadastro(); 
                setAbaAtiva('entrar'); 
            } else {
                alert(data.message || data.erro || "Erro ao realizar cadastro.");
            }
        } catch (error) {
            console.error("Erro na requisição:", error);
            alert("Não foi possível conectar ao servidor.");
        }
    };

    const handleRecuperacao = async (e) => {
        e.preventDefault();
        if (!email) {
            alert("Por favor, digite o seu e-mail institucional.");
            return;
        }
        try {
            const response = await fetch(`${baseUrl}/recuperar-senha`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });
            const data = await response.json();
            if (response.ok && data.sucesso) {
                alert(data.mensagem || data.message || "Instruções enviadas com sucesso!");
                setEmail('');
                setAbaAtiva('entrar');
            } else {
                alert(data.message || data.mensagem || "Não foi possível enviar o e-mail de recuperação.");
            }
        } catch (error) {
            console.error("Erro ao recuperar senha:", error);
            alert("Erro de conexão com o servidor.");
        }
    };

    const msgErroStyle = { color: '#ef4444', fontSize: '12px', marginTop: '4px', display: 'block', marginLeft: '2px' };

    return (
        <div className="login-container">
            <div className="campus-tag">
                <span className="status-dot"></span> IFSP CÂMPUS BRAGANÇA PAULISTA
            </div>

            <div className="login-card">
                <header className="login-header">
                    <div className="logo-icon">
                        <img src={logo} alt="Logo do aplicativo" />
                    </div>
                    <p>Caronas universitárias exclusivas do IFSP<br/>Câmpus Bragança Paulista</p>
                </header>
                {abaAtiva !== 'recuperar' && (
                    <div className="tabs">
                        <button className={`tab ${abaAtiva === 'entrar' ? 'active' : ''}`}
                            onClick={() => mudarAba('entrar')}>
                            Entrar
                        </button>
                        <button className={`tab ${abaAtiva === 'cadastro' ? 'active' : ''}`}
                            onClick={() => mudarAba('cadastro')}>
                            Criar Conta
                        </button>
                    </div>
                )}
                
                {abaAtiva === 'entrar' && (
                    <div >
                        <button type="button" className="btn-suap">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                            Entrar com SUAP / IFSP
                        </button>

                        <div className="divider">
                            <span>ou acesse com seu e-mail institucional</span>
                        </div>

                        <form onSubmit={handleLogin} className="login-form">
                            <div className="input-group">
                                <label>Prontuário ou E-mail Institucional</label>
                                <div className="input-wrapper">
                                    <svg className="input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                                    <input type="text" placeholder="BP1234567 ou nome@aluno.ifsp.edu.br" value={prontuario}
                                        onChange={(e) => setProntuario(e.target.value)} />
                                </div>
                            </div>

                            <div className="input-group">
                                <div className="label-row">
                                    <label>Senha</label>
                                    <a className="link-esqueci" onClick={() => mudarAba('recuperar')} >
                                        Esqueci minha senha</a>
                                </div>
                                <div className="input-wrapper" style={{ position: 'relative' }}>
                                    <svg className="input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                                    <input type={mostrarSenha ? "text" : "password"} placeholder="Sua senha de acesso" value={senha} onChange={(e) => setSenha(e.target.value)} style={{ paddingRight: '40px' }} />
                                    <div onClick={toggleSenha} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', pointerEvents: 'auto', display: 'flex', alignItems: 'center' }}>
                                        {mostrarSenha ? (
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                                        ) : (
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M2 2L22 22" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path> <path d="M6.71277 6.7226C3.66479 8.79527 2 12 2 12C2 12 5.63636 19 12 19C14.0503 19 15.8174 18.2734 17.2711 17.2884M11 5.05822C11.3254 5.02013 11.6588 5 12 5C18.3636 5 22 12 22 12C22 12 21.3082 13.3317 20 14.8335" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path> <path d="M14 14.2362C13.4692 14.7112 12.7684 15.0001 12 15.0001C10.3431 15.0001 9 13.657 9 12.0001C9 11.1764 9.33193 10.4303 9.86932 9.88818" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="checkbox-group">
                                <input type="checkbox" id="lembrar" 
                                    checked={lembrarAcesso}
                                    onChange={handleLembrarChange}
                                    style={{ cursor: 'pointer' }}/>
                                <label htmlFor="lembrar">Lembrar meu acesso neste computador</label>
                            </div>

                            <button type="submit" className="btn-entrar">
                                Entrar 
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                            </button>
                        </form>
                    </div>
                )}
                
                {abaAtiva === 'cadastro' && (
                    <div>
                        <form onSubmit={handleSubmitCadastro(onSubmitCadastro)} className="login-form">
                            
                            <div className="input-group">
                                <label>Nome Completo</label>
                                <div className="input-wrapper">
                                    <svg className="input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                                    <input 
                                        type="text" 
                                        placeholder="Nome e Sobrenome" 
                                        {...registerCadastro("nomeComp", { required: "O nome completo é obrigatório" })} 
                                    />
                                </div>
                                {errorsCadastro.nomeComp && <span style={msgErroStyle}>{errorsCadastro.nomeComp.message}</span>}
                            </div>

                            <div className="input-group">
                                <label>Prontuário</label>
                                <div className="input-wrapper">
                                    <svg className="input-icon" width="18" height="18" viewBox="0 0 24 24" fill="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4m4-2.5a.5.5 0 0 1 .5-.5h4a.5.5 0 0 1 0 1h-4a.5.5 0 0 1-.5-.5M9 8a.5.5 0 0 1 .5-.5h4a.5.5 0 0 1 0 1h-4A.5.5 0 0 1 9 8m1 2.5a.5.5 0 0 1 .5-.5h3a.5.5 0 0 1 0 1h-3a.5.5 0 0 1-.5-.5"/><path d="M2 2a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM1 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H8.96q.04-.245.04-.5C9 10.567 7.21 9 5 9c-2.086 0-3.8 1.398-3.984 3.181A1 1 0 0 1 1 12z"/></svg>
                                    <input 
                                        type="text" 
                                        placeholder="BP1234567" 
                                        {...registerCadastro("prontuario", { 
                                            required: "O prontuário é obrigatório",
                                            validate: (value) => value.toUpperCase().startsWith('BP') || "O prontuário deve iniciar obrigatoriamente com 'BP'"
                                        })} 
                                    />
                                </div>
                                {errorsCadastro.prontuario && <span style={msgErroStyle}>{errorsCadastro.prontuario.message}</span>}
                                
                                <label htmlFor="perfil" style={{ marginTop: '12px' }}>Perfil</label>
                                <div className="input-wrapper">
                                    {perfilSelecionado === 'motorista' ? (
                                        <svg className="input-icon" width="18" height="18" fill="#6B7280" viewBox="0 0 16 16"><path d="M2.52 3.515A2.5 2.5 0 0 1 4.82 2h6.362c1 0 1.904.596 2.298 1.515l.792 1.848c.075.175.21.319.38.404.5.25.855.715.965 1.262l.335 1.679q.05.242.049.49v.413c0 .814-.39 1.543-1 1.997V13.5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1-.5.5v-1.338c-1.292.048-2.745.088-4 .088s-2.708-.04-4-.088V13.5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1-.5.5v-1.892c-.61-.454-1-1.183-1-1.997v-.413a2.5 2.5 0 0 1 .049-.49l.335-1.68c.11-.546.465-1.012.964-1.261a.8.8 0 0 0 .381-.404l.792-1.848ZM3 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2m10 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2M6 8a1 1 0 0 0 0 2h4a1 1 0 1 0 0-2zM2.906 5.189a.51.51 0 0 0 .497.731c.91-.073 3.35-.17 4.597-.17s3.688.097 4.597.17a.51.51 0 0 0 .497-.731l-.956-1.913A.5.5 0 0 0 11.691 3H4.309a.5.5 0 0 0-.447.276L2.906 5.19Z"/></svg>
                                    ) : (
                                        <svg className="input-icon" fill="#6B7280" height="18" width="18" viewBox="0 0 128 128"><g strokeWidth="0"></g><g strokeLinecap="round" strokeLinejoin="round"></g><g><path d="M44.7,46.3c-2.1-13.7,17.6-17.8,20.8-3.9l5.4,26.8l20.1,0c5.8,0,8.9,4.7,8.9,9v36.4c0,8.9-12.6,8.8-12.6-0.2V86.2H61.6 c-6,0-9.7-4.1-10.6-8.8L44.7,46.3z"></path> <path d="M54.1,30.3c6.5,0,11.8-5.2,11.9-11.8C66,12,60.7,6.7,54.1,6.7c-6.5,0-11.8,5.2-11.8,11.7C42.3,25,47.5,30.3,54.1,30.3"></path> <path d="M28.4,60.6c-1.4-7.6,8.6-9.4,10-1.8l4.4,23.9c1,5,4.6,9.2,9.8,10.8c1.6,0.5,3.3,0.5,4.8,0.6l14.5,0.1 c7.7,0,7.7,10.1-0.1,10.1l-15.2-0.1c-2.3,0-4.7-0.3-7-1c-9-2.7-15.3-10.1-16.9-18.7L28.4,60.6z"></path> </g></svg>
                                    )}
                                    <select id="perfil" {...registerCadastro("perfil")}>
                                        <option value="motorista">Motorista</option>
                                        <option value="passageiro">Passageiro</option>
                                    </select>
                                </div>
                            </div>
                            {perfilSelecionado === 'motorista' && (
                                <div className="input-group">
                                    <label>Número da CNH</label>
                                    <div className="input-wrapper">
                                        <svg className="input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                                        <input 
                                            type="text" 
                                            placeholder="Apenas números (11 dígitos)" 
                                            maxLength="11" 
                                            {...registerCadastro("cnh", { 
                                                required: "A CNH é obrigatória para motoristas",
                                                pattern: { value: /^[0-9]{11}$/, message: "A CNH deve conter exatos 11 números" }
                                            })} 
                                        />
                                    </div>
                                    {errorsCadastro.cnh && <span style={msgErroStyle}>{errorsCadastro.cnh.message}</span>}
                                </div>
                            )}

                            <div className="input-group">
                                <label>E-mail Institucional</label>
                                <div className="input-wrapper">
                                    <svg className="input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2" ry="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>
                                    <input 
                                        type="email" 
                                        placeholder="exemplo@aluno.ifsp.edu.br" 
                                        {...registerCadastro("email", { 
                                            required: "O e-mail é obrigatório",
                                            validate: (value) => value.toLowerCase().includes('ifsp.edu.br') || "O e-mail deve ser institucional (conter 'ifsp.edu.br')"
                                        })} 
                                    />
                                </div>
                                {errorsCadastro.email && <span style={msgErroStyle}>{errorsCadastro.email.message}</span>}
                            </div>

                            <div className="input-group">
                                <div className="label-row">
                                    <label>Criar Senha</label>
                                </div>
                                <div className="input-wrapper" style={{ position: 'relative' }}>
                                    <svg className="input-icon" width="18" height="18" fill="currentColor" viewBox="0 0 16 16"><path d="M0 8a4 4 0 0 1 7.465-2H14a.5.5 0 0 1 .354.146l1.5 1.5a.5.5 0 0 1 0 .708l-1.5 1.5a.5.5 0 0 1-.708 0L13 9.207l-.646.647a.5.5 0 0 1-.708 0L11 9.207l-.646.647a.5.5 0 0 1-.708 0L9 9.207l-.646.647A.5.5 0 0 1 8 10h-.535A4 4 0 0 1 0 8m4-3a3 3 0 1 0 2.712 4.285A.5.5 0 0 1 7.163 9h.63l.853-.854a.5.5 0 0 1 .708 0l.646.647.646-.647a.5.5 0 0 1 .708 0l.646.647.646-.647a.5.5 0 0 1 .708 0l.646.647.793-.793-1-1h-6.63a.5.5 0 0 1-.451-.285A3 3 0 0 0 4 5"/><path d="M4 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0"/></svg>
                                    <input 
                                        type={mostrarSenha ? "text" : "password"} 
                                        placeholder="Sua senha de acesso" 
                                        style={{ paddingRight: '40px' }} 
                                        {...registerCadastro("senha", { required: "A senha é obrigatória" })} 
                                    />
                                    <div onClick={toggleSenha} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', pointerEvents: 'auto', display: 'flex', alignItems: 'center' }}>
                                        {mostrarSenha ? (
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                                        ) : (
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M2 2L22 22" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path> <path d="M6.71277 6.7226C3.66479 8.79527 2 12 2 12C2 12 5.63636 19 12 19C14.0503 19 15.8174 18.2734 17.2711 17.2884M11 5.05822C11.3254 5.02013 11.6588 5 12 5C18.3636 5 22 12 22 12C22 12 21.3082 13.3317 20 14.8335" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path> <path d="M14 14.2362C13.4692 14.7112 12.7684 15.0001 12 15.0001C9 11.1764 9.33193 10.4303 9.86932 9.88818" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg>
                                        )}
                                    </div>
                                </div>
                                {errorsCadastro.senha && <span style={msgErroStyle}>{errorsCadastro.senha.message}</span>}
                            </div>

                            <button type="submit" className="btn-entrar">
                                <svg width="18" height="18" fill="currentColor" viewBox="0 0 16 16"><path d="M6 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6m2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0m4 8c0 1-1 1-1 1H1s-1 0-1-1 1-4 6-4 6 3 6 4m-1-.004c-.001-.246-.154-.986-.832-1.664C9.516 10.68 8.289 10 6 10s-3.516.68-4.168 1.332c-.678.678-.83 1.418-.832 1.664z"/><path fillRule="evenodd" d="M13.5 5a.5.5 0 0 1 .5.5V7h1.5a.5.5 0 0 1 0 1H14v1.5a.5.5 0 0 1-1 0V8h-1.5a.5.5 0 0 1 0-1H13V5.5a.5.5 0 0 1 .5-.5"/></svg>
                                Criar Conta
                            </button>

                        </form>
                    </div>
                )}
                
                {abaAtiva === 'recuperar' && (
                    <div className="MostrarAreaRecuperacao">
                        <div style={{textAlign: 'center', marginBottom: '1rem'}}>
                            <h3 style={{margin: '0 0 8px 0'}}>Recuperar Acesso</h3>
                            <p style={{fontSize: '13px', color: 'var(--text-muted)', margin: 0}}>Enviaremos suas credenciais para o e-mail cadastrado.</p>
                        </div>
                        <form onSubmit={handleRecuperacao} className="login-form">
                            <div className="input-group">
                                <label>E-mail Institucional</label>
                                <div className="input-wrapper">
                                    <svg className="input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2" ry="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>
                                    <input type="email" placeholder="nome@aluno.ifsp.edu.br" value={email} onChange={(e) => setEmail(e.target.value)} required />
                                </div>
                            </div>
                            <button type="submit" className="btn-entrar" style={{marginBottom: '12px'}}>
                                Enviar E-mail de Recuperação
                            </button>
                            <button className="btn-voltar" type="button" onClick={() => setAbaAtiva('entrar')} >
                                Voltar para o Login
                            </button>
                        </form>
                    </div>
                )}
            </div>

            <footer className="login-footer">
                <a href="https://bra.ifsp.edu.br/">
                    Portal IFSP Bragança 
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginLeft: '4px'}}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                </a>
                <span className="dot-separator">•</span>
                <a href="#">Central de Suporte & Diretrizes</a>
            </footer>
        </div>
    );
}

export default Login;