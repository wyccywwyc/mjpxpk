package com.mahjong.mapper;

import com.mahjong.entity.GameRecord;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import java.util.List;

/**
 * 游戏记录Mapper
 */
@Mapper
public interface GameRecordMapper {
    
    /**
     * 插入游戏记录
     */
    int insert(GameRecord gameRecord);
    
    /**
     * 根据房间ID查询最新的游戏记录
     */
    GameRecord selectLatestByRoomId(@Param("roomId") Long roomId);
    
    /**
     * 根据房间ID查询所有游戏记录
     */
    List<GameRecord> selectByRoomId(@Param("roomId") Long roomId);
    
    /**
     * 更新游戏记录
     */
    int updateById(GameRecord gameRecord);
    
    /**
     * 完成游戏
     */
    int completeGame(@Param("id") Long id);
}