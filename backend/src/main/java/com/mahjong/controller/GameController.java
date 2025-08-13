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
import java.util.List;

/**
 * 游戏控制器
 */
@RestController
@RequestMapping("/game")
@RequiredArgsConstructor
public class GameController {
    
    private final GameService gameService;
    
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
}