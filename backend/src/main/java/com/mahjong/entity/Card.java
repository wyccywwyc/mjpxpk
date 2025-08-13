package com.mahjong.entity;

import lombok.Data;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

/**
 * 牌实体类
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
public class Card {
    private Integer id;
    private Integer number;
    private String suit;
    private String suitClass;
}