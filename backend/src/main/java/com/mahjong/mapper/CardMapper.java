package com.mahjong.mapper;

import com.mahjong.entity.Card;
import org.apache.ibatis.annotations.Mapper;
import java.util.List;

/**
 * 牌Mapper
 */
@Mapper
public interface CardMapper {
    
    /**
     * 查询所有牌
     */
    List<Card> selectAll();
    
    /**
     * 根据ID查询牌
     */
    Card selectById(Integer id);
}