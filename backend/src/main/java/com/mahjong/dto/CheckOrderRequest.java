package com.mahjong.dto;

import com.mahjong.entity.Card;
import lombok.Data;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * 检查排序请求DTO
 */
@Data
public class CheckOrderRequest {
    @NotNull(message = "房间ID不能为空")
    private Long roomId;
    
    private String playerBName = "B玩家";
    
    private Long userId;
    
    private String sessionId;
    
    @NotEmpty(message = "当前牌序不能为空")
    @Size(min = 10, max = 10, message = "牌序必须包含10张牌")
    private List<Card> currentSequence;
}