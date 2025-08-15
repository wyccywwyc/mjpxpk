-- 简单测试数据插入脚本
-- 只插入用户数据，用于测试排行榜功能

USE mahjong_game;

-- 清理现有数据（可选）
-- DELETE FROM game_records;
-- DELETE FROM users;
-- DELETE FROM game_rooms;

-- 插入测试用户数据（确保所有用户都有best_score）
INSERT INTO users (username, display_name, total_games, best_score, avg_attempts, is_anonymous, created_at) VALUES
('player001', '麻将新手', 5, 12, 15.2, false, NOW() - INTERVAL 5 DAY),
('player002', '排序达人', 8, 10, 13.5, false, NOW() - INTERVAL 4 DAY),
('player003', '挑战者', 12, 8, 11.8, false, NOW() - INTERVAL 3 DAY),
('player004', '游戏高手', 15, 6, 9.2, false, NOW() - INTERVAL 2 DAY),
('player005', '智慧之星', 20, 5, 8.5, false, NOW() - INTERVAL 1 DAY),
('player006', '新手玩家', 3, 18, 20.3, false, NOW() - INTERVAL 6 DAY),
('player007', '进阶玩家', 7, 14, 16.8, false, NOW() - INTERVAL 7 DAY),
('player008', '练习玩家', 2, 22, 25.0, false, NOW() - INTERVAL 8 DAY),
('player009', '体验玩家', 1, 30, 30.0, false, NOW() - INTERVAL 9 DAY),
('player010', '观察玩家', 4, 16, 18.5, false, NOW() - INTERVAL 10 DAY);

-- 验证数据插入
SELECT 'Users inserted:' as message, COUNT(*) as count FROM users;
SELECT 'Users with best_score:' as message, COUNT(*) as count FROM users WHERE best_score IS NOT NULL;

-- 显示插入的数据
SELECT 
    id, username, display_name, total_games, best_score, avg_attempts, created_at
FROM users 
ORDER BY best_score ASC, avg_attempts ASC;