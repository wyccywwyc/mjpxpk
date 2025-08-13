package com.mahjong.service;

import com.mahjong.dto.PageResult;
import com.mahjong.dto.RankingEntry;
import com.mahjong.dto.UserRanking;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * 排名统计服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RankingService {

    /**
     * 获取排行榜
     */
    public PageResult<RankingEntry> getLeaderboard(int page, int size) {
        // TODO: 实现真实的排行榜查询逻辑
        // 这里先返回模拟数据，后续需要连接数据库实现
        List<RankingEntry> mockData = createMockRankingData();
        
        int start = (page - 1) * size;
        int end = Math.min(start + size, mockData.size());
        
        List<RankingEntry> pageData = mockData.subList(start, end);
        
        return new PageResult<>(pageData, mockData.size(), page, size);
    }

    /**
     * 获取用户排名
     */
    public UserRanking getUserRanking(Long userId) {
        // TODO: 实现真实的用户排名查询逻辑
        UserRanking ranking = new UserRanking();
        ranking.setUserId(userId);
        ranking.setUsername("测试用户");
        ranking.setCurrentRank(10);
        ranking.setBestScore(15);
        ranking.setAvgAttempts(new BigDecimal("18.5"));
        ranking.setTotalGames(25);
        ranking.setLastGameTime(LocalDateTime.now().minusHours(2));
        ranking.setRankChange(2);
        ranking.setRankTrend("UP");
        
        return ranking;
    }

    /**
     * 刷新排名缓存
     */
    public void refreshRankings() {
        // TODO: 实现排名缓存刷新逻辑
        log.info("排名缓存已刷新");
    }

    /**
     * 获取用户游戏历史
     */
    public PageResult<Object> getUserGameHistory(Long userId, int page, int size) {
        // TODO: 实现用户游戏历史查询逻辑
        List<Object> mockHistory = new ArrayList<>();
        return new PageResult<>(mockHistory, 0, page, size);
    }

    /**
     * 创建模拟排行榜数据
     */
    private List<RankingEntry> createMockRankingData() {
        List<RankingEntry> data = new ArrayList<>();
        
        String[] usernames = {
            "麻将高手", "排序达人", "挑战者", "游戏玩家", "智慧之星",
            "快手小王", "思维敏捷", "逻辑大师", "策略专家", "竞技之王",
            "数字猎人", "排列专家", "智力挑战", "游戏达人", "思考者",
            "分析师", "计算高手", "推理大师", "智慧玩家", "挑战专家"
        };
        
        for (int i = 0; i < usernames.length; i++) {
            RankingEntry entry = new RankingEntry();
            entry.setRank(i + 1);
            entry.setUserId((long) (i + 1));
            entry.setUsername(usernames[i]);
            entry.setDisplayName(usernames[i]);
            entry.setBestScore(10 + i * 2);
            entry.setAvgAttempts(new BigDecimal(15.5 + i * 1.2).setScale(1, java.math.RoundingMode.HALF_UP));
            entry.setTotalGames(50 - i * 2);
            entry.setLastGameTime(LocalDateTime.now().minusHours(i));
            entry.setIsCurrentUser(false);
            data.add(entry);
        }
        
        return data;
    }
}