// Coneccao com o banco
import mysql from 'mysql2/promise';

async function setupDatabase() {
    try {
        const conexao_inicial = await mysql.createConnection({
            host: "localhost",
            user: "root",
            // Senha do workbench
            password: ""
        });

        await conexao_inicial.query("CREATE DATABASE IF NOT EXISTS beepbeep_db");
        console.log("Banco de dados verificado com sucesso!");
        await conexao_inicial.end(); 

        const db = await mysql.createConnection({
            host: "localhost",
            user: "root",
            // Senha do workbench
            password: "",
            database: "beepbeep_db"
        });
        
        await db.query(`
            CREATE TABLE IF NOT EXISTS Usuarios (
                id INT AUTO_INCREMENT PRIMARY KEY,
                nome_completo VARCHAR(255) NOT NULL,
                prontuario VARCHAR(20) NOT NULL UNIQUE,
                perfil ENUM('motorista', 'passageiro', 'administrador') NOT NULL,
                email VARCHAR(255) NOT NULL UNIQUE,
                senha VARCHAR(255) NOT NULL,
                status_cnh VARCHAR(20) DEFAULT 'pendente', -- Nova coluna adicionada
                data_cadastro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )ENGINE=InnoDB;
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS Veiculos (
                id INT AUTO_INCREMENT PRIMARY KEY,
                motorista_id INT NOT NULL,
                modelo_descricao VARCHAR(100) NOT NULL,
                placa VARCHAR(20) NOT NULL,
                cor VARCHAR(30) NOT NULL,
                vagas_padrao INT NOT NULL DEFAULT 4,
                FOREIGN KEY (motorista_id) REFERENCES Usuarios(id) ON DELETE CASCADE
            )ENGINE=InnoDB;
        `);
        
        await db.query(`
            CREATE TABLE IF NOT EXISTS Caronas (
                id INT AUTO_INCREMENT PRIMARY KEY,
                motorista_id INT NOT NULL,
                origem VARCHAR(255) NOT NULL, 
                destino VARCHAR(255) NOT NULL, 
                horario_saida DATETIME NOT NULL,
                vagas_totais INT NOT NULL,
                status VARCHAR(20) DEFAULT 'agendada', -- Alterado de ENUM para VARCHAR
                data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP, 
                FOREIGN KEY (motorista_id) REFERENCES Usuarios(id) ON DELETE CASCADE
            )ENGINE=InnoDB;
        `);
        
        await db.query(`
            CREATE TABLE IF NOT EXISTS Solicitacoes_carona (
                id INT AUTO_INCREMENT PRIMARY KEY,
                carona_id INT NOT NULL,
                passageiro_id INT NOT NULL,
                ponto_encontro VARCHAR(255), 
                status VARCHAR(20) DEFAULT 'pendente', -- Alterado de ENUM para VARCHAR
                FOREIGN KEY (carona_id) REFERENCES Caronas(id) ON DELETE CASCADE,
                FOREIGN KEY (passageiro_id) REFERENCES Usuarios(id) ON DELETE CASCADE
            )ENGINE=InnoDB;
        `);
        
        await db.query(`
            CREATE TABLE IF NOT EXISTS Avaliacoes (
                id INT AUTO_INCREMENT PRIMARY KEY,
                carona_id INT NOT NULL,
                avaliador_id INT NOT NULL,
                avaliado_id INT NOT NULL,
                nota INT NOT NULL CHECK (nota >= 1 AND nota <= 5),
                comentario TEXT,
                data_avaliacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (carona_id) REFERENCES Caronas(id) ON DELETE CASCADE,
                FOREIGN KEY (avaliador_id) REFERENCES Usuarios(id) ON DELETE CASCADE,
                FOREIGN KEY (avaliado_id) REFERENCES Usuarios(id) ON DELETE CASCADE
            )ENGINE=InnoDB;
        `);

        // Administrador Padrão
        const [rows] = await db.query("SELECT COUNT(*) as total FROM Usuarios WHERE prontuario = 'BPadmin' OR email = '202416360009@ifba.edu.br' ");
        
        if (rows[0].total === 0) {
            await db.query(`
                INSERT INTO Usuarios (nome_completo, prontuario, perfil, email, senha) 
                VALUES ('Administrador Geral', 'BPadmin', 'administrador','202416360009@ifba.edu.br', 'admin123')
            `);
        }

        await db.end();
        console.log("Banco de dados configurado com sucesso! As tabelas já suportam as novas funções de histórico.");

    } catch (erro) {
        console.error(`Erro ao conectar ou criar o banco: ${erro.message}`);
        process.exit(1); 
    }
}

setupDatabase();