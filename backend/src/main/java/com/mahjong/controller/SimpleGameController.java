package com.mahjong.controller;

import com.mahjong.dto.ApiResponse;
import com.mahjong.entity.Card;
import com.mahjong.service.SimpleGameService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 简化版游戏控制器 - 用于测试
 */
@RestController
@RequestMapping("/simple")
@RequiredArgsConstructor
public class SimpleGameController {
    
    private final SimpleGameService gameService;
    
    /**
     * 获取所有牌
     */
    @GetMapping("/cards")
    public ApiResponse<List<Card>> getAllCards() {
        try {
            List<Card> cards = gameService.getAllCards();
            return ApiResponse.success(cards);
        } catch (Exception e) {
            return ApiResponse.error("获取牌数据失败: " + e.getMessage());
        }
    }
    
    /**
     * 生成打乱的牌序
     */
    @GetMapping("/cards/shuffle")
    public ApiResponse<List<Card>> getShuffledCards() {
        try {
            List<Card> cards = gameService.generateShuffledCards();
            return ApiResponse.success(cards);
        } catch (Exception e) {
            return ApiResponse.error("生成打乱牌序失败: " + e.getMessage());
        }
    }
    
    /**
     * 健康检查
     */
    @GetMapping("/health")
    public ApiResponse<String> health() {
        return ApiResponse.success("简化版游戏服务正常运行");
    }
}