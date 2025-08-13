package com.mahjong.service;

import com.mahjong.entity.Card;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * 简化版游戏服务 - 不依赖数据库
 */
@Service
public class SimpleGameService {
    
    /**
     * 获取所有牌（硬编码）
     */
    public List<Card> getAllCards() {
        List<Card> cards = new ArrayList<>();
        
        // 万
        cards.add(new Card(0, 1, "万", "suit-wan"));
        cards.add(new Card(1, 2, "万", "suit-wan"));
        cards.add(new Card(2, 3, "万", "suit-wan"));
        
        // 筒
        cards.add(new Card(3, 1, "筒", "suit-tong"));
        cards.add(new Card(4, 2, "筒", "suit-tong"));
        cards.add(new Card(5, 3, "筒", "suit-tong"));
        
        // 条
        cards.add(new Card(6, 1, "条", "suit-tiao"));
        cards.add(new Card(7, 2, "条", "suit-tiao"));
        cards.add(new Card(8, 3, "条", "suit-tiao"));
        
        // 额外的牌
        cards.add(new Card(9, 4, "万", "suit-wan"));
        
        return cards;
    }
    
    /**
     * 生成打乱的牌序
     */
    public List<Card> generateShuffledCards() {
        List<Card> cards = getAllCards();
        Collections.shuffle(cards);
        return cards;
    }
}