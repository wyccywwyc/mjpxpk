package com.mahjong.entity;

import lombok.Data;
import java.math.BigDecimal;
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
    private Integer bestScore;
    private BigDecimal avgAttempts;
    private Integer currentRank;
    private Boolean isAnonymous;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}