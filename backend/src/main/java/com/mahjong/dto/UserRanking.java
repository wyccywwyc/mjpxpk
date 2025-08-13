package com.mahjong.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 用户排名DTO
 */
@Data
public class UserRanking {
    private Long userId;
    private String username;
    private String displayName;
    private Integer currentRank;
    private Integer bestScore;
    private BigDecimal avgAttempts;
    private Integer totalGames;
    private LocalDateTime lastGameTime;
    private Integer rankChange; // 排名变化，正数表示上升，负数表示下降
    private String rankTrend; // UP, DOWN, SAME
}