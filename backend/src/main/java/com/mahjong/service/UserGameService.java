package com.mahjong.service;

import com.mahjong.entity.User;
import com.mahjong.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

/**
 * 用户游戏服务
 * 处理相同用户名的游戏记录累加
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class UserGameService {

    private final UserMapper userMapper;

    /**
     * 记录游戏尝试（更新现有用户记录）
     * 每次点击确认排序都调用，在现有用户记录上 game_count +1
     * 如果完成游戏，还会更新best_score为历史最佳
     */
    @Transactional
    public Long recordGameAttempt(String username, String displayName, Integer gameScore, 
                                 BigDecimal avgAttempts, Boolean isAnonymous, Boolean isCompleted) {
        try {
            log.info("记录游戏尝试: username={}, score={}, completed={}", username, gameScore, isCompleted);
            
            // 查找现有用户记录
            User existingUser = userMapper.selectByUsername(username);
            
            if (existingUser != null) {
                // 更新现有用户记录
                log.info("更新现有用户记录: userId={}, 当前game_count={}", existingUser.getId(), existingUser.getGameCount());
                
                // 更新 game_count +1
                int newGameCount = (existingUser.getGameCount() != null ? existingUser.getGameCount() : 0) + 1;
                
                Integer newBestScore = existingUser.getBestScore();
                
                if (isCompleted) {
                    // 游戏完成时，不增加 game_count，只更新 best_score
                    // 获取该用户所有记录中已有的最佳分数
                    Integer currentBestScore = userMapper.selectBestScoreByUsername(username);
                    
                    // 比较当前次数和历史最佳分数，取最小值作为新的最佳分数
                    if (currentBestScore == null || gameScore < currentBestScore) {
                        newBestScore = gameScore;
                    } else {
                        newBestScore = currentBestScore;
                    }
                    
                    log.info("游戏完成，计算最佳分数: 当前次数={}, 历史最佳={}, 最终best_score={}", 
                            gameScore, currentBestScore, newBestScore);
                    
                    // 更新该用户名的所有记录的 best_score
                    int result = userMapper.updateAllBestScoresByUsername(username, newBestScore);
                    
                    if (result > 0) {
                        log.info("所有记录的最佳分数已更新: username={}, newBestScore={}, 更新记录数={}", 
                                username, newBestScore, result);
                        return existingUser.getId();
                    } else {
                        log.error("更新最佳分数失败: username={}", username);
                        return null;
                    }
                } else {
                    // 游戏未完成时，正常更新 game_count +1
                    newGameCount = (existingUser.getGameCount() != null ? existingUser.getGameCount() : 0) + 1;
                    
                    // 执行更新
                    int result = userMapper.updateUserGameAttempt(existingUser.getId(), newGameCount, newBestScore, avgAttempts);
                    
                    if (result > 0) {
                        log.info("用户游戏尝试已更新: userId={}, newGameCount={}", 
                                existingUser.getId(), newGameCount);
                        return existingUser.getId();
                    } else {
                        log.error("更新用户游戏尝试失败: userId={}", existingUser.getId());
                        return null;
                    }
                }

                
            } else {
                // 创建新用户记录
                log.info("创建新用户记录: username={}", username);
                
                User newUser = new User();
                newUser.setUsername(username);
                newUser.setDisplayName(displayName);
                newUser.setTotalGames(1);
                newUser.setGameCount(1);  // 第一次尝试
                newUser.setBestScore(isCompleted ? gameScore : null);
                newUser.setAvgAttempts(avgAttempts);
                newUser.setIsAnonymous(isAnonymous != null ? isAnonymous : false);
                
                int result = userMapper.insertGameRecord(newUser);
                
                if (result > 0) {
                    log.info("新用户记录已创建: username={}, userId={}", username, newUser.getId());
                    return newUser.getId();
                } else {
                    log.error("创建新用户记录失败: username={}", username);
                    return null;
                }
            }
            
        } catch (Exception e) {
            log.error("记录游戏尝试失败: username={}, score={}", username, gameScore, e);
            throw new RuntimeException("记录游戏尝试失败: " + e.getMessage(), e);
        }
    }

    /**
     * 记录用户游戏结果
     * 如果用户名已存在，则累加游戏次数；如果是新用户名，则创建新记录
     * 
     * @param username 用户名
     * @param displayName 显示名称
     * @param gameScore 游戏成绩（尝试次数）
     * @param avgAttempts 平均尝试次数
     * @param isAnonymous 是否匿名用户
     * @return 用户记录ID
     */
    @Transactional
    public Long recordGameResult(String username, String displayName, Integer gameScore, 
                                BigDecimal avgAttempts, Boolean isAnonymous) {
        return recordGameResult(username, displayName, gameScore, avgAttempts, isAnonymous, true);
    }
    
    /**
     * 记录用户游戏结果（完整版本）
     * 
     * @param username 用户名
     * @param displayName 显示名称
     * @param gameScore 游戏成绩（尝试次数）
     * @param avgAttempts 平均尝试次数
     * @param isAnonymous 是否匿名用户
     * @param isCompleted 是否完成游戏
     * @return 用户记录ID
     */
    @Transactional
    public Long recordGameResult(String username, String displayName, Integer gameScore, 
                                BigDecimal avgAttempts, Boolean isAnonymous, Boolean isCompleted) {
        try {
            log.info("开始记录游戏结果: username={}, score={}, completed={}", username, gameScore, isCompleted);
            
            // 检查是否已有该用户名的记录
            User existingUser = userMapper.selectByUsername(username);
            
            if (existingUser != null) {
                // 直接插入新的游戏记录（每次游戏都是新记录）
                User gameRecord = new User();
                gameRecord.setUsername(username);
                gameRecord.setDisplayName(displayName);
                gameRecord.setTotalGames(1);  // 保留原字段
                gameRecord.setGameCount(1);   // 新字段：每次游戏的次数
                
                // 只有游戏完成时才设置分数，这样排行榜查询时MIN(best_score)会正确工作
                gameRecord.setBestScore(isCompleted ? gameScore : null);
                gameRecord.setAvgAttempts(avgAttempts);
                gameRecord.setIsAnonymous(isAnonymous != null ? isAnonymous : false);
                
                int result = userMapper.insertGameRecord(gameRecord);
                
                if (result > 0) {
                    log.info("用户游戏记录已保存: username={}, score={}, recordId={}", 
                            username, gameScore, gameRecord.getId());
                    return gameRecord.getId();
                } else {
                    log.error("保存游戏记录失败: username={}, score={}", username, gameScore);
                    return null;
                }
            } else {
                // 创建新的用户记录
                User gameRecord = new User();
                gameRecord.setUsername(username);
                gameRecord.setDisplayName(displayName);
                gameRecord.setTotalGames(1);  // 保留原字段
                gameRecord.setGameCount(1);   // 新字段：每次游戏的次数
                gameRecord.setBestScore(isCompleted ? gameScore : null);
                gameRecord.setAvgAttempts(avgAttempts);
                gameRecord.setIsAnonymous(isAnonymous != null ? isAnonymous : false);
                
                int result = userMapper.insertGameRecord(gameRecord);
                
                if (result > 0) {
                    log.info("新用户游戏记录已保存: username={}, score={}, recordId={}", 
                            username, gameScore, gameRecord.getId());
                    return gameRecord.getId();
                } else {
                    log.error("保存游戏记录失败: username={}, score={}", username, gameScore);
                    return null;
                }
            }
            
        } catch (Exception e) {
            log.error("记录用户游戏结果失败: username={}, score={}", username, gameScore, e);
            throw new RuntimeException("记录游戏结果失败: " + e.getMessage(), e);
        }
    }
    


    /**
     * 获取用户统计信息（按用户名聚合）
     * 
     * @param username 用户名
     * @return 用户统计信息
     */
    public com.mahjong.dto.UserStats getUserStats(String username) {
        try {
            return userMapper.selectUserStatsByUsername(username);
        } catch (Exception e) {
            log.error("获取用户统计失败: username={}", username, e);
            return null;
        }
    }

    /**
     * 获取用户排名（按用户名）
     * 
     * @param username 用户名
     * @return 排名位置
     */
    public Integer getUserRank(String username) {
        try {
            return userMapper.selectUserRankByUsername(username);
        } catch (Exception e) {
            log.error("获取用户排名失败: username={}", username, e);
            return null;
        }
    }

    /**
     * 检查用户名是否存在
     * 注意：在新设计中，用户名可以重复，所以这个方法总是返回true
     * 
     * @param username 用户名
     * @return 总是返回true（允许重复用户名）
     */
    public boolean isUsernameExists(String username) {
        // 在新设计中，允许相同用户名，所以总是返回true表示"可以使用"
        return true;
    }
}