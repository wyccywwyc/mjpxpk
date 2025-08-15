-- 测试新的游戏次数统计字段

USE mahjong_game;

-- 清理测试数据
DELETE FROM users WHERE username LIKE 'test_user_%';

-- 插入测试用户
INSERT INTO users (username, display_name, total_games, completed_games, failed_games, 
                  consecutive_wins, max_consecutive_wins, last_game_date, games_today, wins_today,
                  best_score, avg_attempts, is_anonymous) 
VALUES 
('test_user_1', '测试用户1', 10, 8, 2, 3, 5, CURDATE(), 3, 2, 5, 6.25, false),
('test_user_2', '测试用户2', 15, 12, 3, 0, 8, CURDATE(), 5, 4, 3, 5.83, false),
('test_user_3', '测试用户3', 5, 3, 2, 1, 2, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 0, 0, 7, 8.33, true);

-- 查询测试结果
SELECT 
    username,
    display_name,
    total_games,
    completed_games,
    failed_games,
    ROUND((completed_games * 100.0 / total_games), 2) as success_rate,
    consecutive_wins,
    max_consecutive_wins,
    last_game_date,
    games_today,
    wins_today,
    best_score,
    avg_attempts,
    is_anonymous
FROM users 
WHERE username LIKE 'test_user_%'
ORDER BY best_score ASC, avg_attempts ASC;

-- 测试游戏次数更新功能
-- 模拟用户test_user_1完成一局游戏
UPDATE users 
SET total_games = total_games + 1,
    completed_games = completed_games + 1,
    consecutive_wins = consecutive_wins + 1,
    max_consecutive_wins = GREATEST(max_consecutive_wins, consecutive_wins + 1),
    last_game_date = CURDATE(),
    games_today = CASE 
        WHEN last_game_date = CURDATE() THEN games_today + 1
        ELSE 1
    END,
    wins_today = CASE 
        WHEN last_game_date = CURDATE() THEN wins_today + 1
        WHEN last_game_date != CURDATE() THEN 1
        ELSE wins_today + 1
    END,
    best_score = CASE 
        WHEN best_score IS NULL OR 4 < best_score THEN 4
        ELSE best_score
    END,
    updated_at = CURRENT_TIMESTAMP
WHERE username = 'test_user_1';

-- 查看更新后的结果
SELECT 
    username,
    total_games,
    completed_games,
    failed_games,
    consecutive_wins,
    max_consecutive_wins,
    games_today,
    wins_today,
    best_score
FROM users 
WHERE username = 'test_user_1';

-- 模拟用户test_user_2失败一局游戏
UPDATE users 
SET total_games = total_games + 1,
    failed_games = failed_games + 1,
    consecutive_wins = 0,  -- 失败重置连续获胜
    last_game_date = CURDATE(),
    games_today = CASE 
        WHEN last_game_date = CURDATE() THEN games_today + 1
        ELSE 1
    END,
    updated_at = CURRENT_TIMESTAMP
WHERE username = 'test_user_2';

-- 查看更新后的结果
SELECT 
    username,
    total_games,
    completed_games,
    failed_games,
    consecutive_wins,
    max_consecutive_wins,
    games_today,
    wins_today
FROM users 
WHERE username = 'test_user_2';

-- 清理测试数据
-- DELETE FROM users WHERE username LIKE 'test_user_%';