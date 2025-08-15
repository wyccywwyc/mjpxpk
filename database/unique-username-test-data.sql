-- 用户名唯一的测试数据
USE mahjong_game;

-- 清理现有数据
DELETE FROM game_records;
DELETE FROM users;

-- 插入测试用户数据（每个用户名唯一）
INSERT INTO users (username, display_name, total_games, best_score, avg_attempts, is_anonymous, created_at) VALUES
('小明', '小明', 5, 8, 12.4, false, NOW() - INTERVAL 5 DAY),
('小红', '小红', 8, 10, 14.2, false, NOW() - INTERVAL 4 DAY),
('小刚', '小刚', 12, 6, 9.8, false, NOW() - INTERVAL 3 DAY),
('小丽', '小丽', 3, 15, 18.7, false, NOW() - INTERVAL 2 DAY),
('小华', '小华', 7, 12, 16.3, false, NOW() - INTERVAL 1 DAY),
('游客001', '游客', 2, 20, 22.5, true, NOW() - INTERVAL 6 DAY),
('游客002', '游客', 1, 25, 25.0, true, NOW() - INTERVAL 7 DAY),
('挑战者', '挑战者', 15, 5, 7.2, false, NOW() - INTERVAL 8 DAY),
('高手', '高手', 20, 4, 6.5, false, NOW() - INTERVAL 9 DAY),
('新手', '新手', 1, 30, 30.0, false, NOW() - INTERVAL 10 DAY);

-- 验证数据
SELECT 'Inserted users:' as info;
SELECT id, username, display_name, total_games, best_score, avg_attempts, is_anonymous 
FROM users 
ORDER BY best_score ASC, avg_attempts ASC;

-- 验证用户名唯一性
SELECT 'Username uniqueness check:' as info;
SELECT username, COUNT(*) as count 
FROM users 
GROUP BY username 
HAVING COUNT(*) > 1;

-- 预览排行榜
SELECT 'Ranking preview:' as info;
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
    total_games
FROM users
WHERE total_games > 0 OR best_score IS NOT NULL
ORDER BY 
    CASE WHEN best_score IS NULL THEN 1 ELSE 0 END,
    best_score ASC, 
    avg_attempts ASC, 
    total_games DESC;