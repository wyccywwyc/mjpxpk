package com.mahjong.controller;

import com.mahjong.dto.ApiResponse;
import com.mahjong.dto.CheckOrderRequest;
import com.mahjong.dto.CreateGameRequest;
import com.mahjong.entity.Card;
import com.mahjong.entity.GameRecord;
import com.mahjong.entity.GameRoom;
import com.mahjong.service.GameService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 游戏控制器
 */
@RestController
@RequestMapping("/game")
@RequiredArgsConstructor
public class GameController {
    
    private final GameService gameService;
    private final com.mahjong.service.UserService userService;
    
    /**
     * 健康检查
     */
    @GetMapping("/health")
    public ApiResponse<String> health() {
        return ApiResponse.success("游戏服务正常运行");
    }
    
    /**
     * 获取所有牌
     */
    @GetMapping("/cards")
    public ApiResponse<List<Card>> getAllCards() {
        List<Card> cards = gameService.getAllCards();
        return ApiResponse.success(cards);
    }
    
    /**
     * 生成打乱的牌序
     */
    @GetMapping("/cards/shuffle")
    public ApiResponse<List<Card>> getShuffledCards() {
        List<Card> cards = gameService.generateShuffledCards();
        return ApiResponse.success(cards);
    }
    
    /**
     * 获取洗牌后的卡牌 (前端兼容接口)
     */
    @GetMapping("/shuffled-cards")
    public ApiResponse<List<Card>> getShuffledCardsCompat() {
        List<Card> cards = gameService.generateShuffledCards();
        return ApiResponse.success(cards);
    }
    
    /**
     * 创建游戏
     */
    @PostMapping("/create")
    public ApiResponse<GameRoom> createGame(@Valid @RequestBody CreateGameRequest request) {
        GameRoom gameRoom = gameService.createGame(request);
        return ApiResponse.success("游戏创建成功", gameRoom);
    }
    
    /**
     * 根据房间码获取游戏信息
     */
    @GetMapping("/room/{roomCode}")
    public ApiResponse<GameRoom> getGameByRoomCode(@PathVariable String roomCode) {
        GameRoom gameRoom = gameService.getGameByRoomCode(roomCode);
        if (gameRoom == null) {
            return ApiResponse.error(404, "游戏房间不存在");
        }
        return ApiResponse.success(gameRoom);
    }
    
    /**
     * 锁定房间牌序
     */
    @PostMapping("/room/{roomId}/lock")
    public ApiResponse<Void> lockRoom(@PathVariable Long roomId) {
        gameService.lockRoom(roomId);
        return ApiResponse.success("牌序已锁定", null);
    }
    
    /**
     * 解锁房间牌序
     */
    @PostMapping("/room/{roomId}/unlock")
    public ApiResponse<Void> unlockRoom(@PathVariable Long roomId) {
        gameService.unlockRoom(roomId);
        return ApiResponse.success("牌序已解锁", null);
    }
    
    /**
     * 检查排序
     */
    @PostMapping("/check")
    public ApiResponse<GameRecord> checkOrder(@Valid @RequestBody CheckOrderRequest request) {
        GameRecord gameRecord = gameService.checkOrder(request);
        return ApiResponse.success(gameRecord);
    }
    
    /**
     * 开始游戏
     */
    @PostMapping("/start")
    public ApiResponse<Map<String, Object>> startGame(@RequestBody Map<String, Object> data) {
        // 简单实现，返回会话ID
        Map<String, Object> result = new HashMap<>();
        result.put("sessionId", "session_" + System.currentTimeMillis());
        result.put("status", "started");
        return ApiResponse.success("游戏开始", result);
    }
    
    /**
     * 记录游戏尝试
     */
    @PostMapping("/record-attempt")
    public ApiResponse<Map<String, Object>> recordAttempt(@RequestBody Map<String, Object> data) {
        try {
            // 获取请求数据
            Long roomId = data.get("roomId") != null ? Long.valueOf(data.get("roomId").toString()) : null;
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> currentSequence = (List<Map<String, Object>>) data.get("currentSequence");
            Integer attemptNumber = data.get("attemptNumber") != null ? Integer.valueOf(data.get("attemptNumber").toString()) : 1;
            
            // 获取用户信息
            String username = (String) data.get("username");
            String displayName = (String) data.get("displayName");
            Boolean isAnonymous = data.get("isAnonymous") != null ? 
                Boolean.valueOf(data.get("isAnonymous").toString()) : false;
            
            // 获取目标序列
            GameRoom gameRoom = null;
            if (roomId != null) {
                gameRoom = gameService.getGameRoomById(roomId);
            }
            
            int correctCount = 0;
            boolean isCompleted = false;
            
            if (gameRoom != null && currentSequence != null) {
                List<Card> targetSequence = gameRoom.getTargetSequence();
                System.out.println("目标序列: " + targetSequence);
                System.out.println("当前序列: " + currentSequence);
                correctCount = calculateCorrectCount(targetSequence, currentSequence);
                isCompleted = correctCount == targetSequence.size();
                System.out.println("正确数量: " + correctCount);
            } else {
                System.out.println("gameRoom 或 currentSequence 为空");
                System.out.println("gameRoom: " + gameRoom);
                System.out.println("currentSequence: " + currentSequence);
            }
            
            Map<String, Object> result = new HashMap<>();
            result.put("attemptCount", attemptNumber);
            result.put("correctCount", correctCount);
            result.put("isCompleted", isCompleted);
            result.put("currentSequence", currentSequence);
            
            // 每次尝试都需要记录（不管是否完成）
            if (username != null && !username.trim().isEmpty()) {
                try {
                    Long recordId = userService.recordGameAttempt(
                        username, 
                        displayName != null ? displayName : username, 
                        attemptNumber, 
                        isAnonymous,
                        isCompleted
                    );
                    result.put("recordId", recordId);
                    
                    if (isCompleted) {
                        result.put("message", "游戏完成，记录已保存");
                        System.out.println("游戏完成记录已保存: username=" + username + ", attempts=" + attemptNumber + ", recordId=" + recordId);
                    } else {
                        result.put("message", "尝试记录已保存");
                        System.out.println("游戏尝试记录已保存: username=" + username + ", attempts=" + attemptNumber + ", recordId=" + recordId);
                    }
                } catch (Exception e) {
                    System.err.println("保存游戏记录失败: " + e.getMessage());
                    e.printStackTrace();
                    result.put("warning", "记录保存失败: " + e.getMessage());
                }
            } else {
                System.out.println("缺少用户信息，无法保存记录: username=" + username);
                result.put("warning", "缺少用户信息，无法保存记录");
            }
            
            return ApiResponse.success("尝试记录成功", result);
        } catch (Exception e) {
            System.err.println("记录游戏尝试失败: " + e.getMessage());
            e.printStackTrace();
            Map<String, Object> result = new HashMap<>();
            result.put("attemptCount", 1);
            result.put("correctCount", 0);
            result.put("isCompleted", false);
            result.put("error", e.getMessage());
            return ApiResponse.success("尝试记录成功", result);
        }
    }
    
    /**
     * 计算正确位置的数量
     */
    private int calculateCorrectCount(List<Card> targetSequence, List<Map<String, Object>> currentSequence) {
        if (targetSequence == null || currentSequence == null) {
            return 0;
        }
        
        int correctCount = 0;
        int minLength = Math.min(targetSequence.size(), currentSequence.size());
        
        for (int i = 0; i < minLength; i++) {
            Card targetCard = targetSequence.get(i);
            Map<String, Object> currentCard = currentSequence.get(i);
            
            if (targetCard != null && currentCard != null) {
                Object currentCardId = currentCard.get("id");
                if (currentCardId != null) {
                    Long targetId = Long.valueOf(targetCard.getId());
                    Long currentId = null;
                    
                    // 统一转换为 Long
                    try {
                        currentId = Long.valueOf(currentCardId.toString());
                    } catch (NumberFormatException e) {
                        System.out.println("无法转换 ID: " + currentCardId);
                        continue;
                    }
                    
                    System.out.println("比较位置 " + i + ": 目标ID=" + targetId + ", 当前ID=" + currentId + ", 匹配=" + targetId.equals(currentId));
                    
                    if (targetId.equals(currentId)) {
                        correctCount++;
                    }
                }
            }
        }
        
        return correctCount;
    }
    
    /**
     * 完成游戏
     */
    @PostMapping("/complete")
    public ApiResponse<Map<String, Object>> completeGame(@RequestBody Map<String, Object> data) {
        try {
            // 获取游戏完成数据
            String username = (String) data.get("username");
            String displayName = (String) data.get("displayName");
            Integer totalAttempts = data.get("totalAttempts") != null ? 
                Integer.valueOf(data.get("totalAttempts").toString()) : 1;
            Boolean isAnonymous = data.get("isAnonymous") != null ? 
                Boolean.valueOf(data.get("isAnonymous").toString()) : false;
            Boolean isCompleted = data.get("isCompleted") != null ? 
                Boolean.valueOf(data.get("isCompleted").toString()) : false;
            
            Map<String, Object> result = new HashMap<>();
            result.put("completed", isCompleted);
            result.put("finalScore", totalAttempts);
            
            // 游戏完成的记录已经在 recordAttempt 中处理了，这里不需要再次保存
            if (isCompleted) {
                result.put("message", "游戏完成");
                System.out.println("游戏完成: username=" + username + ", attempts=" + totalAttempts);
            }
            
            return ApiResponse.success("游戏完成", result);
        } catch (Exception e) {
            System.err.println("完成游戏处理失败: " + e.getMessage());
            Map<String, Object> result = new HashMap<>();
            result.put("completed", true);
            result.put("finalScore", data.get("totalAttempts"));
            return ApiResponse.success("游戏完成", result);
        }
    }
    
    /**
     * 获取游戏会话
     */
    @GetMapping("/session/{sessionId}")
    public ApiResponse<Map<String, Object>> getGameSession(@PathVariable String sessionId) {
        Map<String, Object> result = new HashMap<>();
        result.put("sessionId", sessionId);
        result.put("status", "active");
        return ApiResponse.success("获取会话成功", result);
    }
    
    /**
     * 暂停游戏
     */
    @PostMapping("/pause/{sessionId}")
    public ApiResponse<String> pauseGame(@PathVariable String sessionId) {
        return ApiResponse.success("游戏已暂停");
    }
    
    /**
     * 恢复游戏
     */
    @PostMapping("/resume/{sessionId}")
    public ApiResponse<String> resumeGame(@PathVariable String sessionId) {
        return ApiResponse.success("游戏已恢复");
    }
    
    /**
     * 放弃游戏
     */
    @PostMapping("/abandon/{sessionId}")
    public ApiResponse<String> abandonGame(@PathVariable String sessionId) {
        return ApiResponse.success("游戏已放弃");
    }
    
    /**
     * 获取游戏统计
     */
    @GetMapping("/stats/{userId}")
    public ApiResponse<Map<String, Object>> getGameStats(@PathVariable Long userId, @RequestParam(defaultValue = "week") String period) {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalGames", 0);
        stats.put("completedGames", 0);
        stats.put("avgAttempts", 0.0);
        return ApiResponse.success("获取统计成功", stats);
    }
    
    /**
     * 获取游戏记录
     */
    @GetMapping("/records/{userId}")
    public ApiResponse<Map<String, Object>> getGameRecords(@PathVariable Long userId, 
                                                          @RequestParam(defaultValue = "1") int page,
                                                          @RequestParam(defaultValue = "10") int size) {
        Map<String, Object> result = new HashMap<>();
        result.put("records", new ArrayList<>());
        result.put("total", 0);
        result.put("page", page);
        result.put("size", size);
        return ApiResponse.success("获取记录成功", result);
    }
}