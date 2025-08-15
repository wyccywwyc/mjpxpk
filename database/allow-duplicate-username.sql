-- 允许相同用户名，每次游戏累加游戏次数的数据库设计
USE mahjong_game;

-- 删除用户名唯一约束（如果存在）
ALTER TABLE users DROP INDEX IF EXISTS uk_username;
ALTER TABLE users DROP INDEX IF EXISTS idx_username;

-- 重新创建普通索引（非唯一）
CREATE INDEX idx_username ON users(username);

-- 创建用户统计视图，按用户名分组统计
CREATE OR REPLACE VIEW user_stats_view AS
SELECT 
    username,
    MIN(display_name) as display_name,  -- 取第一个显示名
    SUM(total_games) as total_games,    -- 累计游戏次数
    MIN(best_score) as best_score,      -- 最好成绩（最小值）
    AVG(avg_attempts) as avg_attempts,  -- 平均尝试次数
    COUNT(*) as record_count,           -- 该用户名的记录数
    MAX(created_at) as last_active,     -- 最后活跃时间
    MAX(updated_at) as last_updated     -- 最后更新时间
FROM users
WHERE total_games > 0 OR best_score IS NOT NULL
GROUP BY username;

-- 创建排行榜视图
CREATE OR REPLACE VIEW ranking_view AS
SELECT 
    ROW_NUMBER() OVER (ORDER BY 
        CASE WHEN best_score IS NULL THEN 1 ELSE 0 END,
        best_score ASC, 
        avg_attempts ASC, 
        total_games DESC
    ) as rank_position,
    username,
    display_name,
    best_score,
    avg_attempts,
    total_games,
    last_active as last_game_time
FROM user_stats_view
ORDER BY 
    CASE WHEN best_score IS NULL THEN 1 ELSE 0 END,
    best_score ASC, 
    avg_attempts ASC, 
    total_games DESC;

-- 验证视图
SELECT 'User stats view:' as info;
SELECT * FROM user_stats_view ORDER BY best_score ASC LIMIT 10;

SELECT 'Ranking view:' as info;
SELECT * FROM ranking_view LIMIT 10;

-- 显示表结构
DESCRIBE users;