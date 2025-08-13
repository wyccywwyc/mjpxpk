-- 麻将排序对战游戏数据库初始化脚本

CREATE DATABASE IF NOT EXISTS mahjong_game CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE mahjong_game;

-- 游戏房间表
CREATE TABLE game_rooms (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    room_code VARCHAR(32) UNIQUE NOT NULL COMMENT '房间码',
    player_a_name VARCHAR(50) DEFAULT 'A玩家' COMMENT 'A玩家名称',
    target_sequence JSON NOT NULL COMMENT '目标牌序(JSON格式)',
    is_locked BOOLEAN DEFAULT FALSE COMMENT '牌序是否锁定',
    status ENUM('WAITING', 'PLAYING', 'COMPLETED') DEFAULT 'WAITING' COMMENT '游戏状态',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_room_code (room_code),
    INDEX idx_status (status)
) COMMENT '游戏房间表';

-- 游戏记录表
CREATE TABLE game_records (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    room_id BIGINT NOT NULL,
    player_b_name VARCHAR(50) DEFAULT 'B玩家' COMMENT 'B玩家名称',
    attempt_count INT DEFAULT 0 COMMENT '尝试次数',
    current_sequence JSON COMMENT '当前牌序',
    correct_count INT DEFAULT 0 COMMENT '正确位置数量',
    is_completed BOOLEAN DEFAULT FALSE COMMENT '是否完成',
    completed_at TIMESTAMP NULL COMMENT '完成时间',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (room_id) REFERENCES game_rooms(id) ON DELETE CASCADE,
    INDEX idx_room_id (room_id),
    INDEX idx_completed (is_completed)
) COMMENT '游戏记录表';

-- 牌的基础数据表
CREATE TABLE cards (
    id INT PRIMARY KEY AUTO_INCREMENT,
    number INT NOT NULL COMMENT '牌面数字',
    suit ENUM('万', '筒', '条') NOT NULL COMMENT '花色',
    suit_class VARCHAR(20) NOT NULL COMMENT 'CSS样式类名',
    INDEX idx_suit (suit)
) COMMENT '牌的基础数据表';

-- 插入基础牌数据
INSERT INTO cards (number, suit, suit_class) VALUES
(1, '万', 'suit-wan'), (2, '万', 'suit-wan'), (3, '万', 'suit-wan'),
(1, '筒', 'suit-tong'), (2, '筒', 'suit-tong'), (3, '筒', 'suit-tong'),
(1, '条', 'suit-tiao'), (2, '条', 'suit-tiao'), (3, '条', 'suit-tiao'),
(4, '万', 'suit-wan');

-- 游戏统计表
CREATE TABLE game_statistics (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    total_games INT DEFAULT 0 COMMENT '总游戏数',
    completed_games INT DEFAULT 0 COMMENT '完成游戏数',
    avg_attempts DECIMAL(5,2) DEFAULT 0 COMMENT '平均尝试次数',
    min_attempts INT DEFAULT 0 COMMENT '最少尝试次数',
    max_attempts INT DEFAULT 0 COMMENT '最多尝试次数',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) COMMENT '游戏统计表';

-- 插入初始统计数据
INSERT INTO game_statistics (total_games, completed_games, avg_attempts, min_attempts, max_attempts) 
VALUES (0, 0, 0, 0, 0);

-- 用户表
CREATE TABLE users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL,
    display_name VARCHAR(100),
    avatar_url VARCHAR(255),
    total_games INT DEFAULT 0 COMMENT '总游戏次数',
    best_score INT DEFAULT NULL COMMENT '最佳成绩(最少尝试次数)',
    avg_attempts DECIMAL(5,2) DEFAULT 0 COMMENT '平均尝试次数',
    current_rank INT DEFAULT NULL COMMENT '当前排名',
    is_anonymous BOOLEAN DEFAULT FALSE COMMENT '是否匿名用户',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_username (username),
    INDEX idx_rank (current_rank),
    INDEX idx_best_score (best_score)
) COMMENT '用户表';

-- 扩展游戏记录表
ALTER TABLE game_records 
ADD COLUMN user_id BIGINT COMMENT '用户ID',
ADD COLUMN session_id VARCHAR(64) COMMENT '游戏会话ID',
ADD COLUMN start_time TIMESTAMP NULL COMMENT '游戏开始时间',
ADD COLUMN end_time TIMESTAMP NULL COMMENT '游戏结束时间',
ADD COLUMN total_duration INT DEFAULT 0 COMMENT '游戏总时长(秒)',
ADD COLUMN ip_address VARCHAR(45) COMMENT 'IP地址',
ADD COLUMN user_agent TEXT COMMENT '用户代理',
ADD FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX idx_user_game ON game_records(user_id, created_at);
CREATE INDEX idx_session ON game_records(session_id);

-- 用户统计表
CREATE TABLE user_statistics (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    date DATE NOT NULL COMMENT '统计日期',
    games_played INT DEFAULT 0 COMMENT '当日游戏次数',
    games_completed INT DEFAULT 0 COMMENT '当日完成游戏次数',
    total_attempts INT DEFAULT 0 COMMENT '当日总尝试次数',
    best_score_today INT DEFAULT NULL COMMENT '当日最佳成绩',
    avg_attempts_today DECIMAL(5,2) DEFAULT 0 COMMENT '当日平均尝试次数',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uk_user_date (user_id, date),
    INDEX idx_date (date)
) COMMENT '用户每日统计表';

-- 排名缓存表
CREATE TABLE ranking_cache (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    username VARCHAR(50) NOT NULL,
    rank_position INT NOT NULL COMMENT '排名位置',
    best_score INT NOT NULL COMMENT '最佳成绩',
    avg_attempts DECIMAL(5,2) NOT NULL COMMENT '平均尝试次数',
    total_games INT NOT NULL COMMENT '总游戏次数',
    last_game_time TIMESTAMP NULL COMMENT '最后游戏时间',
    cache_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '缓存时间',
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uk_user (user_id),
    INDEX idx_rank (rank_position),
    INDEX idx_score (best_score)
) COMMENT '排名缓存表';