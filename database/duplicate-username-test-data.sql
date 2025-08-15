-- 允许重复用户名的测试数据
-- 演示相同用户名的游戏次数累加效果
USE mahjong_game;

-- 清理现有数据
DELETE FROM game_records;
DELETE FROM users;

-- 插入测试数据，包含相同用户名的多次游戏记录
-- 用户 "小明" 的多次游戏记录
INSERT INTO users (username, display_name, total_games, best_score, avg_attempts, is_anonymous, created_at) VALUES
('小明', '小明', 1, 15, 15.0, false, NOW() - INTERVAL 5 DAY),
('小明', '小明', 1, 12, 12.0, false, NOW() - INTERVAL 3 DAY),
('小明', '小明', 1, 8, 8.0, false, NOW() - INTERVAL 1 DAY),

-- 用户 "小红" 的多次游戏记录
('小红', '小红', 1, 20, 20.0, false, NOW() - INTERVAL 6 DAY),
('小红', '小红', 1, 14, 14.0, false, NOW() - INTERVAL 4 DAY),
('小红', '小红', 1, 10, 10.0, false, NOW() - INTERVAL 2 DAY),

-- 用户 "游客" 的多次游戏记录
('游客', '游客', 1, 25, 25.0, true, NOW() - INTERVAL 7 DAY),
('游客', '游客', 1, 18, 18.0, true, NOW() - INTERVAL 5 DAY),
('游客', '游客', 1, 22, 22.0, true, NOW() - INTERVAL 3 DAY),
('游客', '游客', 1, 16, 16.0, true, NOW() - INTERVAL 1 DAY),

-- 其他单次记录用户
('挑战者', '挑战者', 1, 6, 6.0, false, NOW() - INTERVAL 2 DAY),
('高手', '高手', 1, 5, 5.0, false, NOW() - INTERVAL 1 DAY),
('新手', '新手', 1, 30, 30.0, false, NOW() - INTERVAL 4 DAY);

-- 验证原始数据
SELECT 'All individual records:' as info;
SELECT id, username, display_name, total_games, best_score, avg_attempts, created_at FROM users ORDER BY username, created_at;

-- 查看用户统计视图（按用户名分组）
SELECT 'User stats (grouped by username):' as info;
SELECT * FROM user_stats_view ORDER BY best_score ASC, avg_attempts ASC;

-- 查看排行榜视图
SELECT 'Ranking view:' as info;
SELECT * FROM ranking_view;

-- 验证相同用户名的统计效果
SELECT 'Username statistics:' as info;
SELECT 
    username,
    COUNT(*) as record_count,
    SUM(total_games) as total_games,
    MIN(best_score) as best_score,
    AVG(avg_attempts) as avg_attempts,
    MAX(created_at) as last_active
FROM users 
GROUP BY username 
ORDER BY MIN(best_score) ASC;