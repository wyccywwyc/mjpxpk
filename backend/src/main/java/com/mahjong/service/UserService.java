package com.mahjong.service;

import com.mahjong.dto.UserRegistrationRequest;
import com.mahjong.dto.UserStats;
import com.mahjong.entity.User;
import com.mahjong.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * 用户服务类
 */
@Service
@RequiredArgsConstructor
public class UserService {
    
    private final UserMapper userMapper;
    
    /**
     * 用户注册
     */
    @Transactional
    public User registerUser(UserRegistrationRequest request) {
        // 检查用户名是否已存在（允许重复，但记录不同的用户）
        String finalUsername = generateUniqueUsername(request.getUsername());
        
        User user = new User();
        user.setUsername(finalUsername);
        user.setDisplayName(request.getDisplayName() != null ? request.getDisplayName() : finalUsername);
        user.setTotalGames(0);
        user.setBestScore(null);
        user.setAvgAttempts(BigDecimal.ZERO);
        user.setCurrentRank(null);
        user.setIsAnonymous(false);
        
        userMapper.insert(user);
        return user;
    }
    
    /**
     * 创建匿名用户
     */
    @Transactional
    public User createAnonymousUser() {
        String anonymousUsername = "游客_" + System.currentTimeMillis();
        
        User user = new User();
        user.setUsername(anonymousUsername);
        user.setDisplayName(anonymousUsername);
        user.setTotalGames(0);
        user.setBestScore(null);
        user.setAvgAttempts(BigDecimal.ZERO);
        user.setCurrentRank(null);
        user.setIsAnonymous(true);
        
        userMapper.insert(user);
        return user;
    }
    
    /**
     * 根据ID获取用户
     */
    public User getUserById(Long userId) {
        return userMapper.selectById(userId);
    }
    
    /**
     * 根据用户名获取用户
     */
    public User getUserByUsername(String username) {
        return userMapper.selectByUsername(username);
    }
    
    /**
     * 获取用户统计信息
     */
    public UserStats getUserStats(Long userId) {
        return userMapper.selectUserStats(userId);
    }
    
    /**
     * 更新用户游戏统计
     */
    @Transactional
    public void updateUserGameStats(Long userId, Integer attempts, boolean completed) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            return;
        }
        
        // 更新总游戏次数
        int newTotalGames = user.getTotalGames() + 1;
        
        // 更新最佳成绩
        Integer newBestScore = user.getBestScore();
        if (completed && (newBestScore == null || attempts < newBestScore)) {
            newBestScore = attempts;
        }
        
        // 计算平均尝试次数（只计算完成的游戏）
        BigDecimal newAvgAttempts = calculateAverageAttempts(userId, attempts, completed);
        
        userMapper.updateUserStats(userId, newTotalGames, newBestScore, newAvgAttempts);
    }
    
    /**
     * 检查用户名是否可用
     */
    public boolean isUsernameAvailable(String username) {
        return !userMapper.existsByUsername(username);
    }
    
    /**
     * 生成唯一用户名
     */
    private String generateUniqueUsername(String baseUsername) {
        if (!userMapper.existsByUsername(baseUsername)) {
            return baseUsername;
        }
        
        // 如果用户名已存在，添加时间戳后缀
        return baseUsername + "_" + System.currentTimeMillis();
    }
    
    /**
     * 计算平均尝试次数
     */
    private BigDecimal calculateAverageAttempts(Long userId, Integer currentAttempts, boolean completed) {
        // 这里简化处理，实际应该查询所有完成的游戏记录来计算
        // 为了性能考虑，可以维护一个累计值
        UserStats stats = userMapper.selectUserStats(userId);
        if (stats == null || !completed) {
            return BigDecimal.ZERO;
        }
        
        int completedGames = stats.getCompletedGames() != null ? stats.getCompletedGames() : 0;
        BigDecimal currentAvg = stats.getAvgAttempts() != null ? stats.getAvgAttempts() : BigDecimal.ZERO;
        
        if (completedGames == 0) {
            return BigDecimal.valueOf(currentAttempts);
        }
        
        // 计算新的平均值
        BigDecimal totalAttempts = currentAvg.multiply(BigDecimal.valueOf(completedGames))
                                            .add(BigDecimal.valueOf(currentAttempts));
        return totalAttempts.divide(BigDecimal.valueOf(completedGames + 1), 2, BigDecimal.ROUND_HALF_UP);
    }
}