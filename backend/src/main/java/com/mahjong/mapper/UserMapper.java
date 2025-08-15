package com.mahjong.mapper;

import com.mahjong.entity.User;
import com.mahjong.dto.UserStats;
import com.mahjong.dto.RankingEntry;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import java.math.BigDecimal;
import java.util.List;

/**
 * 用户数据访问接口
 */
@Mapper
public interface UserMapper {
    
    /**
     * 插入用户
     */
    int insert(User user);
    
    /**
     * 根据ID查询用户
     */
    User selectById(@Param("id") Long id);
    
    /**
     * 根据用户名查询用户
     */
    User selectByUsername(@Param("username") String username);
    
    /**
     * 更新用户信息
     */
    int updateById(User user);
    
    /**
     * 检查用户名是否存在
     */
    boolean existsByUsername(@Param("username") String username);
    
    /**
     * 获取用户统计信息
     */
    UserStats selectUserStats(@Param("userId") Long userId);
    
    /**
     * 更新用户游戏统计
     */
    int updateUserStats(@Param("userId") Long userId, 
                       @Param("totalGames") Integer totalGames,
                       @Param("bestScore") Integer bestScore,
                       @Param("avgAttempts") java.math.BigDecimal avgAttempts);
    
    /**
     * 获取排行榜数据
     */
    List<RankingEntry> selectRankingList(@Param("offset") Integer offset, 
                                        @Param("limit") Integer limit);
    
    /**
     * 获取排行榜总数
     */
    Long countRankingUsers();
    
    /**
     * 获取用户排名
     */
    Integer selectUserRank(@Param("userId") Long userId);
    
    /**
     * 根据用户名获取用户统计信息
     */
    UserStats selectUserStatsByUsername(@Param("username") String username);
    
    /**
     * 插入新的游戏记录
     */
    int insertGameRecord(User user);
    
    /**
     * 更新用户最佳成绩（如果更好的话）
     */
    int updateUserBestScore(@Param("username") String username, 
                           @Param("bestScore") Integer bestScore,
                           @Param("avgAttempts") java.math.BigDecimal avgAttempts);
    
    /**
     * 根据用户名获取排名
     */
    Integer selectUserRankByUsername(@Param("username") String username);
    
    /**
     * 更新游戏次数统计
     */
    int updateGameCounts(@Param("username") String username,
                        @Param("completedIncrement") Integer completedIncrement,
                        @Param("failedIncrement") Integer failedIncrement,
                        @Param("consecutiveWins") Integer consecutiveWins);
    
    /**
     * 根据用户名查询最佳分数
     */
    Integer selectBestScoreByUsername(@Param("username") String username);
    
    /**
     * 更新用户游戏尝试记录
     */
    int updateUserGameAttempt(@Param("userId") Long userId,
                             @Param("gameCount") Integer gameCount,
                             @Param("bestScore") Integer bestScore,
                             @Param("avgAttempts") BigDecimal avgAttempts);
    
    /**
     * 根据用户名查询最小的 game_count 值
     */
    Integer selectMinGameCountByUsername(@Param("username") String username);
    
    /**
     * 只更新用户的最佳分数
     */
    int updateUserBestScoreOnly(@Param("userId") Long userId,
                               @Param("bestScore") Integer bestScore);
    
    /**
     * 更新指定用户名的所有记录的最佳分数
     */
    int updateAllBestScoresByUsername(@Param("username") String username,
                                     @Param("bestScore") Integer bestScore);
}