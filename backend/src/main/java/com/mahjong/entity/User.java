package com.mahjong.entity;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * 用户实体类
 */
@Data
public class User {
    private Long id;
    private String username;
    private String displayName;
    private String avatarUrl;
    private Integer totalGames;
    private Integer gameCount;  // 每次游戏的次数
    private Integer bestScore;
    private BigDecimal avgAttempts;
    private Boolean isAnonymous;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Integer currentRank;
}