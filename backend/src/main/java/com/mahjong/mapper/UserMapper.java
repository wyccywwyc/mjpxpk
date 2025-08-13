package com.mahjong.mapper;

import com.mahjong.entity.User;
import com.mahjong.dto.UserStats;
import com.mahjong.dto.RankingEntry;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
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
}