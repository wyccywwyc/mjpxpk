-- 新的测试数据，演示相同用户名的不同记录
USE mahjong_game;

-- 清理现有数据
DELETE FROM game_records;
DELETE FROM users;

-- 插入测试数据，包含相同用户名的不同记录
INSERT INTO users (username, user_id, display_name, total_games, best_score, avg_attempts, is_anonymous, created_at) VALUES
-- 用户 "小明" 的多次游戏记录
('小明', 'xiaoming_001', '小明', 3, 15, 18.5, false, NOW() - INTERVAL 5 DAY),
('小明', 'xiaoming_002', '小明', 2, 12, 16.0, false, NOW() - INTERVAL 3 DAY),
('小明', 'xiaoming_003', '小明', 1, 8, 8.0, false, NOW() - INTERVAL 1 DAY),

-- 用户 "小红" 的多次游戏记录
('小红', 'xiaohong_001', '小红', 4, 20, 22.5, false, NOW() - INTERVAL 6 DAY),
('小红', 'xiaohong_002', '小红', 3, 14, 17.3, false, NOW() - INTERVAL 4 DAY),
('小红', 'xiaohong_003', '小红', 2, 10, 12.5, false, NOW() - INTERVAL 2 DAY),

-- 用户 "游客" 的多次游戏记录（匿名用户）
('游客', 'guest_001', '游客', 1, 25, 25.0, true, NOW() - INTERVAL 7 DAY),
('游客', 'guest_002', '游客', 2, 18, 20.5, true, NOW() - INTERVAL 5 DAY),
('游客', 'guest_003', '游客', 1, 22, 22.0, true, NOW() - INTERVAL 3 DAY),
('游客', 'guest_004', '游客', 3, 16, 19.3, true, NOW() - INTERVAL 1 DAY),

-- 其他单次记录用户
('挑战者', 'challenger_001', '挑战者', 5, 6, 9.2, false, NOW() - INTERVAL 2 DAY),
('高手', 'expert_001', '高手', 8, 5, 7.8, false, NOW() - INTERVAL 1 DAY),
('新手', 'newbie_001', '新手', 2, 30, 35.0, false, NOW() - INTERVAL 4 DAY);

-- 验证插入的数据
SELECT 'All user records:' as info;
SELECT id, username, user_id, display_name, total_games, best_score, avg_attempts, is_anonymous FROM users ORDER BY username, created_at;

-- 查看排行榜视图数据（按用户名分组后的最佳成绩）
SELECT 'Ranking view (grouped by username):' as info;
SELECT * FROM user_ranking_view ORDER BY best_score ASC, avg_attempts ASC;

-- 验证相同用户名的最佳成绩
SELECT 'Best scores by username:' as info;
SELECT 
    username,
    COUNT(*) as record_count,
    SUM(total_games) as total_games,
    MIN(best_score) as best_score,
    AVG(avg_attempts) as avg_attempts
FROM users 
GROUP BY username 
ORDER BY MIN(best_score) ASC;