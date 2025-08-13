package com.mahjong.entity;

import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 游戏记录实体类
 */
@Data
public class GameRecord {
    private Long id;
    private Long userId;
    private String sessionId;
    private Long roomId;
    private String playerBName;
    private Integer attemptCount;
    private List<Card> currentSequence;
    private Integer correctCount;
    private Boolean isCompleted;
    private LocalDateTime completedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}