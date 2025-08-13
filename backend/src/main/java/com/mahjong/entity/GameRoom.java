package com.mahjong.entity;

import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 游戏房间实体类
 */
@Data
public class GameRoom {
    private Long id;
    private String roomCode;
    private String playerAName;
    private List<Card> targetSequence;
    private Boolean isLocked;
    private String status; // WAITING, PLAYING, COMPLETED
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}