-- 为用户表添加游戏次数字段
USE mahjong_game;

-- 添加 game_count 字段，用于记录每次游戏的次数
ALTER TABLE users ADD COLUMN game_count INT DEFAULT 1 COMMENT '每次游戏的次数，默认为1' AFTER total_games;

-- 为现有数据设置默认值
UPDATE users SET game_count = 1 WHERE game_count IS NULL;

-- 创建索引以提高查询性能
CREATE INDEX idx_users_game_count ON users(game_count);

-- 显示修改后的表结构
DESCRIBE users;

-- 验证现有数据
SELECT 'Updated table structure:' as info;
SELECT id, username, display_name, total_games, game_count, best_score, avg_attempts, created_at 
FROM users 
ORDER BY username, created_at 
LIMIT 10;

-- 验证统计查询（包含新字段）
SELECT 'Statistics with game_count:' as info;
SELECT 
    username,
    COUNT(*) as record_count,           -- 记录数量
    SUM(total_games) as total_games,    -- 总游戏次数（原字段）
    SUM(game_count) as total_game_count, -- 总游戏次数（新字段）
    MIN(best_score) as best_score,      -- 最佳成绩
    AVG(avg_attempts) as avg_attempts   -- 平均尝试次数
FROM users 
GROUP BY username 
ORDER BY MIN(best_score) ASC;