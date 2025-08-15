-- 恢复用户名唯一约束的数据库设计
USE mahjong_game;

-- 删除之前创建的视图
DROP VIEW IF EXISTS user_ranking_view;

-- 删除user_id字段（如果存在）
ALTER TABLE users DROP COLUMN IF EXISTS user_id;

-- 删除相关索引
DROP INDEX IF EXISTS idx_username_user_id ON users;
DROP INDEX IF EXISTS idx_user_id ON users;

-- 确保用户名唯一约束
ALTER TABLE users ADD UNIQUE KEY uk_username (username);

-- 重新创建用户名索引
CREATE INDEX idx_username ON users(username);

-- 清理重复的用户名数据（保留最早的记录）
DELETE u1 FROM users u1
INNER JOIN users u2 
WHERE u1.id > u2.id AND u1.username = u2.username;

-- 显示当前表结构
DESCRIBE users;

-- 验证用户名唯一性
SELECT username, COUNT(*) as count 
FROM users 
GROUP BY username 
HAVING COUNT(*) > 1;