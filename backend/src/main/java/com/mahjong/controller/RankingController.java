package com.mahjong.controller;

import com.mahjong.dto.ApiResponse;
import com.mahjong.dto.PageResult;
import com.mahjong.dto.RankingEntry;
import com.mahjong.dto.UserRanking;
import com.mahjong.service.RankingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

/**
 * 排名统计控制器
 */
@Slf4j
@RestController
@RequestMapping("/api/rankings")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class RankingController {

    private final RankingService rankingService;

    /**
     * 获取排行榜
     */
    @GetMapping("/leaderboard")
    public ApiResponse<PageResult<RankingEntry>> getLeaderboard(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        try {
            log.info("获取排行榜，页码: {}, 页大小: {}", page, size);
            PageResult<RankingEntry> result = rankingService.getLeaderboard(page, size);
            return ApiResponse.success(result);
        } catch (Exception e) {
            log.error("获取排行榜失败", e);
            return ApiResponse.error("获取排行榜失败: " + e.getMessage());
        }
    }

    /**
     * 获取用户排名
     */
    @GetMapping("/user/{userId}")
    public ApiResponse<UserRanking> getUserRanking(@PathVariable Long userId) {
        try {
            log.info("获取用户排名，用户ID: {}", userId);
            UserRanking ranking = rankingService.getUserRanking(userId);
            return ApiResponse.success(ranking);
        } catch (Exception e) {
            log.error("获取用户排名失败，用户ID: {}", userId, e);
            return ApiResponse.error("获取用户排名失败: " + e.getMessage());
        }
    }

    /**
     * 刷新排名缓存
     */
    @PostMapping("/refresh")
    public ApiResponse<Void> refreshRankings() {
        try {
            log.info("刷新排名缓存");
            rankingService.refreshRankings();
            return ApiResponse.success(null);
        } catch (Exception e) {
            log.error("刷新排名缓存失败", e);
            return ApiResponse.error("刷新排名缓存失败: " + e.getMessage());
        }
    }

    /**
     * 获取用户游戏历史
     */
    @GetMapping("/user/{userId}/history")
    public ApiResponse<PageResult<Object>> getUserGameHistory(
            @PathVariable Long userId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            log.info("获取用户游戏历史，用户ID: {}, 页码: {}, 页大小: {}", userId, page, size);
            PageResult<Object> result = rankingService.getUserGameHistory(userId, page, size);
            return ApiResponse.success(result);
        } catch (Exception e) {
            log.error("获取用户游戏历史失败，用户ID: {}", userId, e);
            return ApiResponse.error("获取用户游戏历史失败: " + e.getMessage());
        }
    }
}