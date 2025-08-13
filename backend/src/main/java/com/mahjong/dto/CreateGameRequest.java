package com.mahjong.dto;

import com.mahjong.entity.Card;
import lombok.Data;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * 创建游戏请求DTO
 */
@Data
public class CreateGameRequest {
    private String playerAName = "A玩家";
    
    @NotEmpty(message = "目标牌序不能为空")
    @Size(min = 10, max = 10, message = "牌序必须包含10张牌")
    private List<Card> targetSequence;
}