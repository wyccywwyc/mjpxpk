package com.mahjong.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 排行榜条目DTO
 */
@Data
public class RankingEntry {
    private Integer rank;
    private Long userId;
    private String username;
    private String displayName;
    private Integer bestScore;
    private BigDecimal avgAttempts;
    private Integer totalGames;
    private LocalDateTime lastGameTime;
    private Boolean isCurrentUser;
}