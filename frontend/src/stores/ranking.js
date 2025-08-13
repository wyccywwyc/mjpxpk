import { defineStore } from 'pinia'
import { rankingApi } from '@/api/ranking'
import { storage, STORAGE_KEYS } from '@/utils/storage'
import { networkManager } from '@/utils/network'
import { ElMessage } from 'element-plus'

export const useRankingStore = defineStore('ranking', {
  state: () => ({
    // 排行榜数据
    leaderboard: {
      data: [],
      total: 0,
      currentPage: 1,
      pageSize: 20,
      lastUpdated: null
    },
    
    // 用户排名信息
    userRanking: {
      rank: null,
      score: null,
      percentile: null,
      nearbyRankings: [],
      trend: []
    },
    
    // 排名统计
    rankingStats: {
      totalPlayers: 0,
      averageScore: 0,
      bestScore: null,
      recentGames: 0
    },
    
    // 缓存设置
    cache: {
      leaderboardTTL: 5 * 60 * 1000, // 5分钟
      userRankingTTL: 2 * 60 * 1000, // 2分钟
      statsTTL: 10 * 60 * 1000 // 10分钟
    },
    
    // 加载状态
    loading: {
      leaderboard: false,
      userRanking: false,
      stats: false,
      refreshing: false
    },
    
    // 自动刷新
    autoRefresh: {
      enabled: true,
      interval: 30000, // 30秒
      timerId: null
    }
  }),

  getters: {
    // 获取当前用户在排行榜中的位置
    currentUserInLeaderboard: (state) => {
      return (userId) => {
        return state.leaderboard.data.find(entry => entry.userId === userId)
      }
    },
    
    // 检查排行榜是否需要刷新
    leaderboardNeedsRefresh: (state) => {
      if (!state.leaderboard.lastUpdated) return true
      return Date.now() - state.leaderboard.lastUpdated > state.cache.leaderboardTTL
    },
    
    // 检查用户排名是否需要刷新
    userRankingNeedsRefresh: (state) => {
      if (!state.userRanking.lastUpdated) return true
      return Date.now() - state.userRanking.lastUpdated > state.cache.userRankingTTL
    },
    
    // 获取排名变化趋势
    rankingTrendDirection: (state) => {
      const trend = state.userRanking.trend
      if (trend.length < 2) return 'stable'
      
      const recent = trend[trend.length - 1]
      const previous = trend[trend.length - 2]
      
      if (recent.rank < previous.rank) return 'up'
      if (recent.rank > previous.rank) return 'down'
      return 'stable'
    }
  },

  actions: {
    /**
     * 获取排行榜数据
     * @param {number} page - 页码
     * @param {number} size - 每页大小
     * @param {boolean} forceRefresh - 强制刷新
     */
    async getLeaderboard(page = 1, size = 20, forceRefresh = false) {
      // 检查缓存
      if (!forceRefresh && !this.leaderboardNeedsRefresh && 
          this.leaderboard.currentPage === page && 
          this.leaderboard.pageSize === size) {
        return this.leaderboard
      }
      
      this.loading.leaderboard = true
      
      try {
        // 尝试从网络获取
        if (networkManager.checkConnection()) {
          const result = await rankingApi.getLeaderboard(page, size)
          
          this.leaderboard = {
            data: result.data.records || [],
            total: result.data.total || 0,
            currentPage: page,
            pageSize: size,
            lastUpdated: Date.now()
          }
          
          // 缓存数据
          this.cacheLeaderboard()
        } else {
          // 离线模式：从缓存加载
          await this.loadLeaderboardFromCache()
        }
        
        return this.leaderboard
      } catch (error) {
        console.error('获取排行榜失败:', error)
        
        // 尝试从缓存加载
        await this.loadLeaderboardFromCache()
        throw error
      } finally {
        this.loading.leaderboard = false
      }
    },

    /**
     * 获取用户排名信息
     * @param {number} userId - 用户ID
     * @param {boolean} forceRefresh - 强制刷新
     */
    async getUserRanking(userId, forceRefresh = false) {
      if (!userId) return null
      
      // 检查缓存
      if (!forceRefresh && !this.userRankingNeedsRefresh) {
        return this.userRanking
      }
      
      this.loading.userRanking = true
      
      try {
        if (networkManager.checkConnection()) {
          const result = await rankingApi.getUserRanking(userId)
          
          this.userRanking = {
            ...result.data,
            lastUpdated: Date.now()
          }
          
          // 缓存数据
          this.cacheUserRanking(userId)
          
          // 获取周围排名
          await this.getNearbyRankings(userId)
        } else {
          // 离线模式：从缓存加载
          await this.loadUserRankingFromCache(userId)
        }
        
        return this.userRanking
      } catch (error) {
        console.error('获取用户排名失败:', error)
        
        // 尝试从缓存加载
        await this.loadUserRankingFromCache(userId)
        throw error
      } finally {
        this.loading.userRanking = false
      }
    },

    /**
     * 获取周围排名
     * @param {number} userId - 用户ID
     * @param {number} range - 范围
     */
    async getNearbyRankings(userId, range = 5) {
      try {
        if (networkManager.checkConnection()) {
          const result = await rankingApi.getNearbyRankings(userId, range)
          this.userRanking.nearbyRankings = result.data || []
        }
      } catch (error) {
        console.error('获取周围排名失败:', error)
      }
    },

    /**
     * 获取排名趋势
     * @param {number} userId - 用户ID
     * @param {number} days - 天数
     */
    async getRankingTrend(userId, days = 7) {
      try {
        if (networkManager.checkConnection()) {
          const result = await rankingApi.getRankingTrend(userId, days)
          this.userRanking.trend = result.data || []
        }
      } catch (error) {
        console.error('获取排名趋势失败:', error)
      }
    },

    /**
     * 获取排名统计
     * @param {boolean} forceRefresh - 强制刷新
     */
    async getRankingStats(forceRefresh = false) {
      // 检查缓存
      if (!forceRefresh && this.rankingStats.lastUpdated && 
          Date.now() - this.rankingStats.lastUpdated < this.cache.statsTTL) {
        return this.rankingStats
      }
      
      this.loading.stats = true
      
      try {
        if (networkManager.checkConnection()) {
          const result = await rankingApi.getRankingStats()
          
          this.rankingStats = {
            ...result.data,
            lastUpdated: Date.now()
          }
          
          // 缓存数据
          storage.set(STORAGE_KEYS.RANKING_STATS, this.rankingStats)
        } else {
          // 离线模式：从缓存加载
          const cached = storage.get(STORAGE_KEYS.RANKING_STATS)
          if (cached) {
            this.rankingStats = cached
          }
        }
        
        return this.rankingStats
      } catch (error) {
        console.error('获取排名统计失败:', error)
        throw error
      } finally {
        this.loading.stats = false
      }
    },

    /**
     * 刷新排名缓存
     */
    async refreshRankings() {
      this.loading.refreshing = true
      
      try {
        if (networkManager.checkConnection()) {
          await rankingApi.refreshRankings()
          
          // 清除本地缓存
          this.clearCache()
          
          // 重新加载数据
          await Promise.all([
            this.getLeaderboard(this.leaderboard.currentPage, this.leaderboard.pageSize, true),
            this.getRankingStats(true)
          ])
          
          ElMessage.success('排名数据已刷新')
        } else {
          ElMessage.warning('当前离线，无法刷新排名数据')
        }
      } catch (error) {
        console.error('刷新排名失败:', error)
        ElMessage.error('刷新排名失败')
        throw error
      } finally {
        this.loading.refreshing = false
      }
    },

    /**
     * 缓存排行榜数据
     */
    cacheLeaderboard() {
      storage.set(STORAGE_KEYS.LEADERBOARD_CACHE, {
        ...this.leaderboard,
        cachedAt: Date.now()
      })
    },

    /**
     * 从缓存加载排行榜
     */
    async loadLeaderboardFromCache() {
      const cached = storage.get(STORAGE_KEYS.LEADERBOARD_CACHE)
      if (cached && !storage.isExpired(STORAGE_KEYS.LEADERBOARD_CACHE, this.cache.leaderboardTTL)) {
        this.leaderboard = cached
        return true
      }
      return false
    },

    /**
     * 缓存用户排名数据
     * @param {number} userId - 用户ID
     */
    cacheUserRanking(userId) {
      storage.set(`${STORAGE_KEYS.USER_RANKING_CACHE}_${userId}`, {
        ...this.userRanking,
        cachedAt: Date.now()
      })
    },

    /**
     * 从缓存加载用户排名
     * @param {number} userId - 用户ID
     */
    async loadUserRankingFromCache(userId) {
      const cached = storage.get(`${STORAGE_KEYS.USER_RANKING_CACHE}_${userId}`)
      if (cached && !storage.isExpired(`${STORAGE_KEYS.USER_RANKING_CACHE}_${userId}`, this.cache.userRankingTTL)) {
        this.userRanking = cached
        return true
      }
      return false
    },

    /**
     * 清除缓存
     */
    clearCache() {
      storage.remove(STORAGE_KEYS.LEADERBOARD_CACHE)
      storage.remove(STORAGE_KEYS.RANKING_STATS)
      
      // 清除用户排名缓存（通过前缀匹配）
      const keys = Object.keys(localStorage)
      keys.forEach(key => {
        if (key.includes(STORAGE_KEYS.USER_RANKING_CACHE)) {
          localStorage.removeItem(key)
        }
      })
    },

    /**
     * 启动自动刷新
     */
    startAutoRefresh() {
      if (!this.autoRefresh.enabled || this.autoRefresh.timerId) {
        return
      }
      
      this.autoRefresh.timerId = setInterval(async () => {
        try {
          if (networkManager.checkConnection() && !this.loading.leaderboard) {
            await this.getLeaderboard(this.leaderboard.currentPage, this.leaderboard.pageSize, true)
          }
        } catch (error) {
          console.error('自动刷新排行榜失败:', error)
        }
      }, this.autoRefresh.interval)
    },

    /**
     * 停止自动刷新
     */
    stopAutoRefresh() {
      if (this.autoRefresh.timerId) {
        clearInterval(this.autoRefresh.timerId)
        this.autoRefresh.timerId = null
      }
    },

    /**
     * 设置自动刷新间隔
     * @param {number} interval - 间隔时间（毫秒）
     */
    setAutoRefreshInterval(interval) {
      this.autoRefresh.interval = interval
      
      if (this.autoRefresh.timerId) {
        this.stopAutoRefresh()
        this.startAutoRefresh()
      }
    },

    /**
     * 更新本地排名（游戏完成后）
     * @param {Object} gameResult - 游戏结果
     * @param {number} userId - 用户ID
     */
    updateLocalRanking(gameResult, userId) {
      if (!gameResult.isCompleted || !userId) return
      
      // 更新用户在排行榜中的数据
      const userEntry = this.leaderboard.data.find(entry => entry.userId === userId)
      if (userEntry) {
        const newScore = gameResult.attemptCount
        
        // 如果是新的最佳成绩，更新排行榜
        if (!userEntry.bestScore || newScore < userEntry.bestScore) {
          userEntry.bestScore = newScore
          userEntry.totalGames += 1
          
          // 重新排序排行榜
          this.leaderboard.data.sort((a, b) => a.bestScore - b.bestScore)
          
          // 更新排名
          this.leaderboard.data.forEach((entry, index) => {
            entry.rank = index + 1
          })
          
          // 缓存更新后的数据
          this.cacheLeaderboard()
        }
      }
    },

    /**
     * 重置排名数据
     */
    resetRankingData() {
      this.leaderboard = {
        data: [],
        total: 0,
        currentPage: 1,
        pageSize: 20,
        lastUpdated: null
      }
      
      this.userRanking = {
        rank: null,
        score: null,
        percentile: null,
        nearbyRankings: [],
        trend: []
      }
      
      this.rankingStats = {
        totalPlayers: 0,
        averageScore: 0,
        bestScore: null,
        recentGames: 0
      }
      
      this.stopAutoRefresh()
      this.clearCache()
    }
  }
})