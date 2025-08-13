package com.mahjong.mapper;

import com.mahjong.entity.GameRoom;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

/**
 * 游戏房间Mapper
 */
@Mapper
public interface GameRoomMapper {
    
    /**
     * 插入游戏房间
     */
    int insert(GameRoom gameRoom);
    
    /**
     * 根据房间码查询游戏房间
     */
    GameRoom selectByRoomCode(@Param("roomCode") String roomCode);
    
    /**
     * 根据ID查询游戏房间
     */
    GameRoom selectById(@Param("id") Long id);
    
    /**
     * 更新游戏房间
     */
    int updateById(GameRoom gameRoom);
    
    /**
     * 锁定房间牌序
     */
    int lockRoom(@Param("id") Long id);
    
    /**
     * 解锁房间牌序
     */
    int unlockRoom(@Param("id") Long id);
}