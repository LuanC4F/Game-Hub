-- PlayDuo - Generic Game Platform
-- Single table for all games

DROP TABLE IF EXISTS rooms;

CREATE TABLE IF NOT EXISTS rooms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    room_code VARCHAR(6) UNIQUE NOT NULL,
    game_type VARCHAR(30) NOT NULL,
    status ENUM('waiting', 'playing', 'finished') DEFAULT 'waiting',
    game_config TEXT,
    game_data MEDIUMTEXT,
    current_turn INT DEFAULT 1,
    winner INT DEFAULT 0,
    last_move_data TEXT,
    player1_name VARCHAR(50),
    player1_token VARCHAR(64),
    player1_last_seen DATETIME,
    player1_connected TINYINT DEFAULT 0,
    player2_name VARCHAR(50),
    player2_token VARCHAR(64),
    player2_last_seen DATETIME,
    player2_connected TINYINT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_room_code (room_code),
    INDEX idx_status (status),
    INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
