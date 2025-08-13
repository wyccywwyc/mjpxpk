package com.mahjong.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 用户统计信息DTO
 */
@Data
public class UserStats {
    private Long userId;
    private String username;
    private String displayName;
    private Integer totalGames;
    private Integer completedGames;
    private Integer bestScore;
    private BigDecimal avgAttempts;
    private Integer currentRank;
    private LocalDateTime lastGameTime;
    private LocalDateTime joinTime;
    
    // 今日统计
    private Integer todayGames;
    private Integer todayCompleted;
    private Integer todayBestScore;
    private BigDecimal todayAvgAttempts;
}