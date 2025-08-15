-- 测试数据插入脚本
-- 用于测试排行榜功能

USE mahjong_game;

-- 插入测试用户数据
INSERT INTO users (username, display_name, total_games, best_score, avg_attempts, is_anonymous) VALUES
('player001', '麻将新手', 5, 12, 15.2, false),
('player002', '排序达人', 8, 10, 13.5, false),
('player003', '挑战者', 12, 8, 11.8, false),
('player004', '游戏高手', 15, 6, 9.2, false),
('player005', '智慧之星', 20, 5, 8.5, false);

-- 先插入游戏房间数据
INSERT INTO game_rooms (room_code, player_a_name, target_sequence, is_locked, status) VALUES
('ROOM001', 'A玩家', '[{"id":0,"number":1,"suit":"万","suitClass":"suit-wan"}]', true, 'COMPLETED'),
('ROOM002', 'A玩家', '[{"id":1,"number":2,"suit":"万","suitClass":"suit-wan"}]', true, 'COMPLETED'),
('ROOM003', 'A玩家', '[{"id":2,"number":3,"suit":"万","suitClass":"suit-wan"}]', true, 'COMPLETED'),
('ROOM004', 'A玩家', '[{"id":3,"number":1,"suit":"筒","suitClass":"suit-tong"}]', true, 'COMPLETED'),
('ROOM005', 'A玩家', '[{"id":4,"number":2,"suit":"筒","suitClass":"suit-tong"}]', true, 'COMPLETED');

-- 然后插入游戏记录（使用正确的room_id）
INSERT INTO game_records (room_id, user_id, player_b_name, attempt_count, correct_count, is_completed, completed_at) VALUES
((SELECT id FROM game_rooms WHERE room_code = 'ROOM001'), 1, '麻将新手', 12, 10, true, NOW() - INTERVAL 1 HOUR),
((SELECT id FROM game_rooms WHERE room_code = 'ROOM002'), 2, '排序达人', 10, 10, true, NOW() - INTERVAL 2 HOUR),
((SELECT id FROM game_rooms WHERE room_code = 'ROOM003'), 3, '挑战者', 8, 10, true, NOW() - INTERVAL 3 HOUR),
((SELECT id FROM game_rooms WHERE room_code = 'ROOM004'), 4, '游戏高手', 6, 10, true, NOW() - INTERVAL 4 HOUR),
((SELECT id FROM game_rooms WHERE room_code = 'ROOM005'), 5, '智慧之星', 5, 10, true, NOW() - INTERVAL 5 HOUR);