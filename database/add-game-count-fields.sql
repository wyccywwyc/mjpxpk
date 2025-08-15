-- 为用户表添加更详细的游戏次数统计字段

USE mahjong_game;

-- 添加新的游戏次数统计字段
ALTER TABLE users 
ADD COLUMN completed_games INT DEFAULT 0 COMMENT '完成的游戏次数',
ADD COLUMN failed_games INT DEFAULT 0 COMMENT '未完成的游戏次数',
ADD COLUMN consecutive_wins INT DEFAULT 0 COMMENT '当前连续获胜次数',
ADD COLUMN max_consecutive_wins INT DEFAULT 0 COMMENT '最大连续获胜次数',
ADD COLUMN last_game_date DATE COMMENT '最后游戏日期',
ADD COLUMN games_today INT DEFAULT 0 COMMENT '今日游戏次数',
ADD COLUMN wins_today INT DEFAULT 0 COMMENT '今日获胜次数';

-- 为新字段添加索引
CREATE INDEX idx_completed_games ON users(completed_games);
CREATE INDEX idx_consecutive_wins ON users(consecutive_wins);
CREATE INDEX idx_last_game_date ON users(last_game_date);

-- 更新现有数据（基于现有的total_games字段）
-- 假设现有的total_games都是完成的游戏
UPDATE users 
SET completed_games = total_games,
    failed_games = 0,
    consecutive_wins = 0,
    max_consecutive_wins = 0,
    last_game_date = DATE(updated_at),
    games_today = 0,
    wins_today = 0
WHERE total_games > 0;