-- 修改用户表结构，允许相同用户名，best_score存储同名用户的最好成绩
USE mahjong_game;

-- 备份现有数据（可选）
-- CREATE TABLE users_backup AS SELECT * FROM users;

-- 删除用户名唯一索引（如果存在）
-- ALTER TABLE users DROP INDEX idx_username;

-- 修改表结构说明
-- 1. 保留id作为主键（自增）
-- 2. username允许重复
-- 3. 添加user_id字段用于标识同一用户的不同记录
-- 4. best_score存储同名用户的最好成绩

-- 添加user_id字段（如果不存在）
ALTER TABLE users ADD COLUMN user_id VARCHAR(50) COMMENT '用户标识ID，可以重复' AFTER username;

-- 创建新的索引
CREATE INDEX idx_username_user_id ON users(username, user_id);
CREATE INDEX idx_user_id ON users(user_id);

-- 为现有数据设置user_id（使用username作为user_id）
UPDATE users SET user_id = username WHERE user_id IS NULL;

-- 创建视图：用户排行榜视图（按用户名分组，显示最好成绩）
CREATE OR REPLACE VIEW user_ranking_view AS
SELECT 
    MIN(u.id) as id,  -- 取最小的记录ID作为代表
    u.username,
    u.user_id,
    MIN(u.display_name) as display_name,  -- 取第一个显示名
    SUM(u.total_games) as total_games,    -- 累计游戏次数
    MIN(u.best_score) as best_score,      -- 最好成绩（最小值）
    AVG(u.avg_attempts) as avg_attempts,  -- 平均尝试次数
    MAX(u.created_at) as last_active,     -- 最后活跃时间
    COUNT(*) as record_count              -- 该用户名的记录数
FROM users u
WHERE u.total_games > 0 OR u.best_score IS NOT NULL
GROUP BY u.username, u.user_id;

-- 验证视图数据
SELECT 'User ranking view data:' as info;
SELECT * FROM user_ranking_view ORDER BY best_score ASC, avg_attempts ASC LIMIT 10;

-- 显示修改后的表结构
DESCRIBE users;