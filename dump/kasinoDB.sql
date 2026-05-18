-- 1. Crear la base de datos
CREATE DATABASE IF NOT EXISTS kasino_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE kasino_db;

-- 2. Tabla de USUARIOS (Identidad)
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL, -- Nunca guardar texto plano
    avatar_url VARCHAR(255),
    role ENUM('USER', 'ADMIN') DEFAULT 'USER',
    is_active BOOLEAN DEFAULT TRUE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email),
    INDEX idx_users_username (username)
) ENGINE=InnoDB;

-- 3. Tabla de WALLETS (Dinero)
-- Se separa del usuario para seguridad y escalabilidad (soporte futuras monedas)
CREATE TABLE wallets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    balance DECIMAL(15, 2) DEFAULT 0.00 CHECK (balance >= 0), -- Evita saldos negativos
    currency VARCHAR(10) DEFAULT 'COINS', -- o 'COINS'
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uk_user_wallet (user_id, currency) -- Un usuario solo tiene una wallet por moneda
) ENGINE=InnoDB;

-- 4. Tabla de JUEGOS (Catálogo)
CREATE TABLE games (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL, -- Ej: 'Texas Holdem', 'Ruleta Europea'
    type ENUM('CARD', 'ROULETTE', 'SLOT', 'DICE') NOT NULL,
    min_bet DECIMAL(10, 2) DEFAULT 1.00,
    max_bet DECIMAL(10, 2) DEFAULT 1000.00,
    is_active BOOLEAN DEFAULT TRUE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    config JSON NULL -- Configuración extra (ej: mazos: 6)
) ENGINE=InnoDB;

-- Datos semilla básicos
INSERT INTO games (name, type, config) VALUES 
('Blackjack Clásico', 'CARD', '{"decks": 6, "soft_17": false}'),
('Ruleta Europea', 'ROULETTE', '{"zeros": 1}'),
('Texas Holdem Poker', 'CARD', '{"blinds": "small/big"}');

-- 5. Tabla de SESIONES (Partidas / Mesas)
CREATE TABLE game_sessions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    game_id INT NOT NULL,
    created_by BIGINT NOT NULL, -- Usuario que creó la mesa
    status ENUM('WAITING', 'ACTIVE', 'FINISHED', 'CANCELED') DEFAULT 'WAITING',
    start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    end_time TIMESTAMP NULL,
    table_state JSON NULL, 
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (game_id) REFERENCES games(id),
    FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_session_status (status)
) ENGINE=InnoDB;

-- 6. Tabla de PARTICIPANTES (Jugadores en una mesa)
CREATE TABLE game_participants (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    game_session_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    
    bet_amount DECIMAL(15, 2) DEFAULT 0.00,
    win_amount DECIMAL(15, 2) DEFAULT 0.00, -- NULL o 0 si pierde
    
    -- AQUÍ ESTÁ LA MAGIA: Estado individual (Cartas propias, Apuestas específicas)
    player_state JSON NULL, 

    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (game_session_id) REFERENCES game_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id),
    UNIQUE KEY uk_session_user (game_session_id, user_id) -- Un usuario no puede estar 2 veces en la misma mesa a la vez
) ENGINE=InnoDB;

-- 7. Tabla de TRANSACCIONES (Auditoría Financiera)
CREATE TABLE transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    wallet_id BIGINT NOT NULL,
    
    amount DECIMAL(15, 2) NOT NULL, -- Positivo (Ganancia/Depósito) o Negativo (Apuesta/Retiro)
    type ENUM('DEPOSIT', 'WITHDRAW', 'BET', 'WIN', 'BONUS', 'REFUND') NOT NULL,
    
    -- Relación polimórfica simplificada (Nullable FK)
    game_session_id BIGINT NULL, -- NULL si es un bono diario o depósito
    description VARCHAR(255) NULL, -- Ej: "Bono Diario Día 3"
    
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (wallet_id) REFERENCES wallets(id),
    FOREIGN KEY (game_session_id) REFERENCES game_sessions(id),
    INDEX idx_trans_wallet (wallet_id),
    INDEX idx_trans_created (createdAt)
) ENGINE=InnoDB;

-- 8. Tabla de AMIGOS (Social)
-- Normalización para evitar registros duplicados A->B y B->A
CREATE TABLE friendships (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    requester_id BIGINT NOT NULL, -- Quien envía
    receiver_id BIGINT NOT NULL,  -- Quien recibe
    status ENUM('PENDING', 'ACCEPTED', 'BLOCKED', 'DECLINED') DEFAULT 'PENDING',
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Restricción para asegurar que no se dupliquen peticiones
    UNIQUE KEY uk_friendship (requester_id, receiver_id)
) ENGINE=InnoDB;

-- 9. Tabla de BONOS DIARIOS (Control de retención)
CREATE TABLE daily_rewards (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    streak_count INT DEFAULT 1, -- Días seguidos
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id),
    UNIQUE KEY uk_user_id (user_id)
) ENGINE=InnoDB;

-- 10. Tabla de tokens
CREATE TABLE refresh_tokens (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  replaced_by_token_id BIGINT NULL,
  created_by_ip VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uk_refresh_token_hash (token_hash),
  KEY idx_refresh_user (user_id),
  KEY idx_refresh_expires (expires_at),
  KEY idx_refresh_revoked (revoked_at),

  CONSTRAINT fk_refresh_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,

  CONSTRAINT fk_refresh_replaced_by
    FOREIGN KEY (replaced_by_token_id) REFERENCES refresh_tokens(id)
    ON DELETE SET NULL
);