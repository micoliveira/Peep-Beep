import express from "express";
import mysql from "mysql2";
import cors from "cors";
import nodemailer from "nodemailer"; 

const app = express();
app.use(cors());
app.use(express.json());


const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "", // Senha para entrar no banco/App workbench
  database: "beepbeep_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

db.getConnection((err, connection) => {
  if (err) { 
      console.error("Erro ao conectar ao MySQL:", err); 
      return; 
  }
  console.log("Conectado ao MySQL com sucesso (Pool de conexões)!");
  connection.release(); // Libera a conexão de teste
});

// ==========================================
// ROTAS DE AUTENTICAÇÃO
// ==========================================

// Função de validação matemática da CNH
const validarCNH = (cnh) => {
    if (!cnh) return false;
    cnh = cnh.replace(/[^\d]/g, ''); 
    if (cnh.length !== 11 || /^(\d)\1+$/.test(cnh)) return false;

    let v = 0, j = 9, k = 1;
    for (let i = 0; i < 9; ++i) {
        v += parseInt(cnh.charAt(i)) * j--;
    }
    let d1 = v % 11;
    if (d1 >= 10) { d1 = 0; k = 2; }
    
    v = 0; j = 1;
    for (let i = 0; i < 9; ++i) {
        v += parseInt(cnh.charAt(i)) * j++;
    }
    let x = v % 11;
    let d2 = (x >= 10) ? 0 : x - k;
    if (d2 < 0) d2 += 11;
    
    return cnh.charAt(9) == d1 && cnh.charAt(10) == d2;
};

// Rota de cadastro ajustada
app.post("/cadastro", (req, res) => {
    const { nomeComp, prontuario, perfil, email, senha, cnh } = req.body;
    
    // Define o status padrão
    let status_cnh = 'pendente';
    
    // Se for motorista, muda para aprovado (ou mantenha pendente dependendo da sua regra)
    if (perfil === 'motorista') {
        status_cnh = 'aprovado'; 
    }

    const sql = `INSERT INTO Usuarios (nome_completo, prontuario, perfil, email, senha, status_cnh) VALUES (?, ?, ?, ?, ?, ?)`;
    
    db.query(sql, [nomeComp, prontuario, perfil, email, senha, status_cnh], (err, result) => {
        if (err) {
            console.error("Erro no cadastro:", err);
            
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ sucesso: false, message: "Este Prontuário ou E-mail já estão cadastrados." });
            }
            
            return res.status(500).json({ sucesso: false, message: "Erro interno no servidor ao cadastrar usuário." });
        }
        
        res.json({ sucesso: true, message: "Usuário cadastrado com sucesso!" });
    });
});

app.post("/login", (req, res) => {
  const { login, senha } = req.body;
  const sql = "SELECT * FROM Usuarios WHERE (email = ? OR prontuario = ?) AND senha = ?";
  
  db.query(sql, [login, login, senha], (err, resu) => {
    if (err) return res.status(500).json({ sucesso: false, erro: err });
    if (resu.length > 0) res.json({ sucesso: true, usuario: resu[0] });
    else res.json({ sucesso: false, message: "Credenciais inválidas" });
  });
});

// ==========================================
// RECUPERAÇÃO DE SENHA
// ==========================================

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "", // EMAIL DE ENVIO
    pass: ""  // SENHA DE APLICATIVO DO EMAIL DE ENVIO
  }
});

app.post("/recuperar-senha", (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ sucesso: false, message: "E-mail não informado." });
  }

  db.query("SELECT email, prontuario, senha FROM Usuarios WHERE email = ?", [email], (err, resu) => {
    if (err) {
      console.error("Erro MySQL:", err);
      return res.status(500).json({ sucesso: false, message: "Erro ao consultar o banco de dados." });
    }

    if (resu.length > 0) {
      const usuario = resu[0];
      const prontuario = usuario.prontuario;
      const senha = usuario.senha;
      const emailDestino = usuario.email; 
     
      const assunto = `BEEP BEEP IF: Mensagem de recuperação de senha ou login`;
      const corpo = `Seu login e senha de acesso para o programa Beep Beep IF: \n\nAcesso Através: \nProntuário: ${prontuario} \nEmail: ${emailDestino} \nSenha: ${senha}`;
      const mailOptions = {
        from: '"Beep Beep IF" <202416360009@ifba.edu.br>', 
        to: emailDestino, 
        subject: assunto,
        text: corpo
      };

      transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
          console.error("Erro ao enviar e-mail pelo Nodemailer:", error);
          return res.status(500).json({ 
            sucesso: false, 
            message: "Falha na autenticação do servidor de e-mail. Verifique as credenciais SMTP." 
          });
        }
        // 2. ALTERAÇÃO: Garantindo que a requisição seja encerrada com sucesso para o frontend
        return res.json({ 
          sucesso: true, 
          message: "O e-mail com os seus dados de acesso foi enviado com sucesso!" 
        });
      });

    } else {
      res.json({ sucesso: false, message: "Não existe um e-mail cadastrado conforme digitado." });
    }
  });
});

// ==========================================
// ÁREA DE BUSCA E SOLICITAÇÃO DE CARONAS
// ==========================================

app.get("/filtros-caronas", (req, res) => {
  const sqlOrigens = "SELECT DISTINCT origem FROM Caronas WHERE status = 'agendada'";

  db.query(sqlOrigens, (err, resOrigens) => {
    if (err) return res.status(500).json(err);
    res.json({
      bairros: resOrigens.map(o => o.origem)
    });
  });
});

app.get("/caronas", (req, res) => {
  // 1. Adicionamos a recepção do usuarioLogadoId
  const { bairro, usuarioLogadoId } = req.query;

  let sql = `
    SELECT 
        c.id, 
        c.origem AS local, 
        c.destino, 
        c.horario_saida AS horario, 
        c.vagas_totais AS vagas,
        u.nome_completo AS nome,
        CONCAT(v.modelo_descricao, ' ', v.cor) AS carro
    FROM Caronas c
    JOIN Usuarios u ON c.motorista_id = u.id
    LEFT JOIN Veiculos v ON u.id = v.motorista_id
    WHERE c.status = 'agendada' 
    AND c.horario_saida >= NOW()
  `;

  const params = [];
  
  // 2. Condição para remover as caronas do próprio usuário da listagem
  if (usuarioLogadoId) {
    sql += " AND c.motorista_id != ?";
    params.push(usuarioLogadoId);
  }

  // Mantém o filtro de bairro que você já tinha
  if (bairro && bairro !== "Todos" && bairro !== "Todos os Bairros") {
    sql += " AND c.origem LIKE ?";
    params.push(`%${bairro}%`);
  }

  sql += " ORDER BY c.horario_saida ASC";

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error("Erro ao buscar caronas:", err);
      return res.status(500).json(err);
    }
    
    const caronasFormatadas = results.map(carona => {
        const dataObjeto = new Date(carona.horario);
        const horaFormatada = dataObjeto.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        
        return {
            ...carona,
            horario: horaFormatada, 
            carro: carona.carro || 'Veículo não informado'
        };
    });

    res.json(caronasFormatadas);
  });
});


app.get("/solicitacao-ativa/:usuarioId", (req, res) => {
  const { usuarioId } = req.params;
  const sql = `
    SELECT 
      sc.id AS solicitacao_id,
      sc.status,
      sc.ponto_encontro,
      u.nome_completo AS motorista_nome,
      c.origem AS local,
      DATE_FORMAT(c.horario_saida, '%H:%i') AS horario
    FROM Solicitacoes_carona sc
    JOIN Caronas c ON sc.carona_id = c.id
    JOIN Usuarios u ON c.motorista_id = u.id
    WHERE sc.passageiro_id = ? AND sc.status = 'pendente'
    LIMIT 1
  `;

  db.query(sql, [usuarioId], (err, results) => {
    if (err) return res.status(500).json(err);
    if (results.length > 0) res.json({ ativa: true, solicitacao: results[0] });
    else res.json({ ativa: false });
  });
});

app.post("/cancelar-solicitacao", (req, res) => {
  const { solicitacaoId } = req.body;
  const sql = "DELETE FROM Solicitacoes_carona WHERE id = ?";
  db.query(sql, [solicitacaoId], (err) => {
    if (err) return res.status(500).json({ sucesso: false, message: "Erro ao cancelar" });
    res.json({ sucesso: true, message: "Solicitação cancelada com sucesso!" });
  });
});

app.post("/solicitar-carona", (req, res) => {
  const { idCarona, idPassageiro, pontoEncontro } = req.body;
  const sql = "INSERT INTO Solicitacoes_carona (carona_id, passageiro_id, ponto_encontro, status) VALUES (?, ?, ?, 'pendente')";
  db.query(sql, [idCarona, idPassageiro, pontoEncontro || 'Ponto Padrão'], (err, result) => {
    if (err) return res.status(500).json({ sucesso: false, message: "Erro ao solicitar carona" });
    res.json({ sucesso: true, idSolicitacao: result.insertId });
  });
});

// ==========================================
// ÁREA DO MOTORISTA
// ==========================================

// retorna carona criada pelo usuario
app.get("/carona-motorista/:id", (req, res) => {
    const motoristaId = req.params.id;

    const sqlCarona = `
        SELECT id, origem AS localSaida, destino, horario_saida AS horario, vagas_totais AS vagas, status
        FROM Caronas
        WHERE motorista_id = ? AND status IN ('agendada', 'em_andamento')
        ORDER BY horario_saida ASC
        LIMIT 1
    `;

    db.query(sqlCarona, [motoristaId], (err, resCaronas) => {
        if (err) return res.status(500).json({ sucesso: false, message: "Erro no banco de dados", erro: err });
        
        if (resCaronas.length === 0) {
            return res.json({ sucesso: true, carona: null });
        }

        const carona = resCaronas[0];

        const sqlPassageiros = `
            SELECT u.nome_completo 
            FROM Solicitacoes_carona sc
            JOIN Usuarios u ON sc.passageiro_id = u.id
            WHERE sc.carona_id = ? AND sc.status = 'aceita'
        `;

        db.query(sqlPassageiros, [carona.id], (err, resPassageiros) => {
            if (err) return res.status(500).json({ sucesso: false, erro: err });

            const passageirosConfirmados = resPassageiros.map(p => p.nome_completo);
            const dataHora = new Date(carona.horario);
            const horaFormatada = !isNaN(dataHora) ? dataHora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : carona.horario;

            res.json({
                sucesso: true,
                carona: {
                    id: carona.id,
                    localSaida: carona.localSaida,
                    destino: carona.destino,
                    horario: horaFormatada,
                    vagas: carona.vagas,
                    vagasOcupadas: passageirosConfirmados.length,
                    passageirosConfirmados: passageirosConfirmados,
                    status: carona.status
                }
            });
        });
    });
});

// procura os pedidos que estao pendente
app.get("/pedidos-carona/:idCarona", (req, res) => {
    const idCarona = req.params.idCarona;

    const sqlPedidos = `
        SELECT sc.id, sc.ponto_encontro AS pontoEncontro, u.nome_completo AS nome, u.perfil AS curso 
        FROM Solicitacoes_carona sc
        JOIN Usuarios u ON sc.passageiro_id = u.id
        WHERE sc.carona_id = ? AND sc.status = 'pendente'
    `;

    db.query(sqlPedidos, [idCarona], (err, resultados) => {
        if (err) return res.status(500).json({ sucesso: false, erro: err });
        
        res.json({ sucesso: true, pedidos: resultados });
    });
});

// ver a questao de aceitar ou recusar pedido
app.post("/responder-pedido", (req, res) => {
    const { idPedido, acao } = req.body; 

    if (!idPedido || !acao) {
        return res.status(400).json({ sucesso: false, message: "Dados incompletos." });
    }

    const novoStatus = acao === 'aceitar' ? 'aceita' : 'recusada';
    const sqlUpdate = `UPDATE Solicitacoes_carona SET status = ? WHERE id = ?`;

    db.query(sqlUpdate, [novoStatus, idPedido], (err, resultado) => {
        if (err) return res.status(500).json({ sucesso: false, erro: err });
        
        if (resultado.affectedRows > 0) {
            res.json({ sucesso: true, message: `Pedido ${novoStatus} com sucesso.` });
        } else {
            res.json({ sucesso: false, message: "Pedido não encontrado." });
        }
    });
});

// buscar seus veiculos cadastrado
app.get("/veiculos/:idUsuario", (req, res) => {
    const { idUsuario } = req.params;
    
    const sql = `SELECT id, modelo_descricao AS modelo, placa, cor FROM Veiculos WHERE motorista_id = ?`;
    
    db.query(sql, [idUsuario], (err, resultados) => {
        if (err) return res.status(500).json({ sucesso: false, erro: err });
        res.json({ sucesso: true, veiculos: resultados });
    });
});

// inserir seus veiculos
app.post("/veiculos", (req, res) => {
    const { idUsuario, modelo, placa, cor } = req.body;
    
    const sql = `INSERT INTO Veiculos (motorista_id, modelo_descricao, placa, cor, vagas_padrao) VALUES (?, ?, ?, ?, ?)`;
    
    db.query(sql, [idUsuario, modelo, placa, cor, 4], (err, resultado) => {
        if (err) {
            console.error("Erro ao salvar veículo no banco:", err);
            return res.status(500).json({ sucesso: false, erro: err });
        }
        res.json({ sucesso: true, id: resultado.insertId });
    });
});

app.post("/publicar-carona", (req, res) => {
    const { idMotorista, horario, vagas, localSaida, destino } = req.body;

    if (!idMotorista || !localSaida || !horario) {
        return res.status(400).json({ sucesso: false, message: "Dados incompletos." });
    }

    const sqlInsert = `
        INSERT INTO Caronas (motorista_id, origem, destino, horario_saida, vagas_totais, status) 
        VALUES (?, ?, ?, ?, ?, 'agendada')
    `;

    db.query(sqlInsert, [idMotorista, localSaida, destino, horario, vagas], (err, resultado) => {
        if (err) {
            console.error("Erro ao publicar carona:", err);
            return res.status(500).json({ sucesso: false, erro: err });
        }
        res.json({ sucesso: true, idCarona: resultado.insertId });
    });
});

app.post('/atualizar-status-carona', (req, res) => {
    const { idCarona, status } = req.body;
    
    const sql = "UPDATE Caronas SET status = ? WHERE id = ?";
    
    db.query(sql, [status, idCarona], (err, result) => {
        if (err) {
            console.error("Erro ao atualizar status:", err);
            return res.status(500).json({ sucesso: false, erro: err });
        }
        res.json({ sucesso: true });
    });
});

// ==========================================
// AREA HISTORICO
// ==========================================

// busca todas as corridas cancelada e concluida
app.get("/historico-passageiro/:idUsuario", (req, res) => {
    const { idUsuario } = req.params;
    
    const sql = `
        SELECT 
            sc.id, 
            sc.status, 
            c.origem, 
            c.destino, 
            DATE_FORMAT(c.horario_saida, '%d/%m/%Y') AS data, 
            u.nome_completo AS motorista 
        FROM Solicitacoes_carona sc
        JOIN Caronas c ON sc.carona_id = c.id
        JOIN Usuarios u ON c.motorista_id = u.id
        WHERE sc.passageiro_id = ? 
        AND (sc.status = 'cancelada' OR c.status = 'concluida')
        ORDER BY c.horario_saida DESC
        LIMIT 10
    `;

    db.query(sql, [idUsuario], (err, results) => {
        if (err) return res.status(500).json({ sucesso: false, erro: err });
        const historicoFormatado = results.map(viagem => ({
            ...viagem,
            status: viagem.status === 'cancelada' ? 'Cancelada' : 'Concluída'
        }));

        res.json({ sucesso: true, historico: historicoFormatado });
    });
});

// Busca a última viagem concluída que o passageiro AINDA NÃO avaliou
app.get("/viagem-para-avaliar/:idUsuario", (req, res) => {
    const { idUsuario } = req.params;
    const sql = `
        SELECT 
            c.id as carona_id,
            c.motorista_id as avaliado_id,
            u.nome_completo as motorista_nome
        FROM Solicitacoes_carona sc
        JOIN Caronas c ON sc.carona_id = c.id
        JOIN Usuarios u ON c.motorista_id = u.id
        WHERE sc.passageiro_id = ? 
          AND sc.status = 'aceita'
          AND c.status = 'concluida'
          AND NOT EXISTS (
              SELECT 1 FROM Avaliacoes a 
              WHERE a.carona_id = c.id AND a.avaliador_id = ?
          )
        ORDER BY c.horario_saida DESC
        LIMIT 1
    `;
    
    db.query(sql, [idUsuario, idUsuario], (err, results) => {
        if (err) return res.status(500).json({ sucesso: false, erro: err });
        
        if (results.length > 0) {
            res.json({ sucesso: true, viagem: results[0] });
        } else {
            res.json({ sucesso: true, viagem: null });
        }
    });
});

// Salva a avaliação no banco de dados
app.post("/avaliar-viagem", (req, res) => {
    const { carona_id, avaliador_id, avaliado_id, nota, comentario } = req.body;
    const sql = `
        INSERT INTO Avaliacoes (carona_id, avaliador_id, avaliado_id, nota, comentario)
        VALUES (?, ?, ?, ?, ?)
    `;
    db.query(sql, [carona_id, avaliador_id, avaliado_id, nota, comentario], (err, result) => {
        if (err) return res.status(500).json({ sucesso: false, erro: err });
        res.json({ sucesso: true, message: "Avaliação salva com sucesso!" });
    });
});

// ==========================================
// TAREFAS AUTOMÁTICAS
// ==========================================


// deletar as caronas com mais de uma de vencida
setInterval(() => {
  const sqlLimpeza = `
    DELETE FROM Caronas 
    WHERE status = 'agendada' 
    AND horario_saida < NOW() - INTERVAL 24 HOUR
  `;

  db.query(sqlLimpeza, (err, result) => {
    if (err) {
      console.error("Erro ao limpar caronas expiradas:", err);
    } else if (result.affectedRows > 0) {
      console.log(`Limpeza automática: ${result.affectedRows} carona(s) expirada(s) excluída(s) do banco de dados.`);
    }
  });
}, 1000 * 60 * 60);

const PORTA = 3001;
app.listen(PORTA, () => {
  console.log(`Servidor Backend a rodar na porta ${PORTA}`);
});