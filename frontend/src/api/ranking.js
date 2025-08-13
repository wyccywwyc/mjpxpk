import { apiService } from './index'
import { ElMessage } from 'element-plus'

/**
 * 排名相关API服务
 */
export const rankingApi = {
  /**
   * 获取排行榜
   * @param {number} page - 页码
   * @param {number} size - 每页大小
   * @returns {Promise} 排行榜数据
   */
  async getLeaderboard(page = 1, size = 20) {
    try {
      return await apiService.get('/rankings/leaderboard', { page, size })
    } catch (error) {
      console.error('获取排行榜失败:', error)
      throw error
    }
  },

  /**
   * 获取用户排名
   * @param {number} userId - 用户ID
   * @returns {Promise} 用户排名信息
   */
  async getUserRanking(userId) {
    try {
      return await apiService.get(`/rankings/user/${userId}`)
    } catch (error) {
      console.error('获取用户排名失败:', error)
      throw error
    }
  },

  /**
   * 刷新排名缓存
   * @returns {Promise} 刷新结果
   */
  async refreshRankings() {
    try {
      const result = await apiService.post('/rankings/refresh')
      ElMessage.success('排名缓存刷新成功')
      return result
    } catch (error) {
      console.error('刷新排名缓存失败:', error)
      throw error
    }
  },

  /**
   * 获取用户游戏历史
   * @param {number} userId - 用户ID
   * @param {number} page - 页码
   * @param {number} size - 每页大小
   * @returns {Promise} 游戏历史数据
   */
  async getUserGameHistory(userId, page = 1, size = 10) {
    try {
      return await apiService.get(`/rankings/user/${userId}/history`, { page, size })
    } catch (error) {
      console.error('获取用户游戏历史失败:', error)
      throw error
    }
  },

  /**
   * 获取排名趋势
   * @param {number} userId - 用户ID
   * @param {number} days - 天数
   * @returns {Promise} 排名趋势数据
   */
  async getRankingTrend(userId, days = 7) {
    try {
      return await apiService.get(`/rankings/user/${userId}/trend`, { days })
    } catch (error) {
      console.error('获取排名趋势失败:', error)
      throw error
    }
  },

  /**
   * 获取周围排名
   * @param {number} userId - 用户ID
   * @param {number} range - 范围
   * @returns {Promise} 周围排名数据
   */
  async getNearbyRankings(userId, range = 5) {
    try {
      return await apiService.get(`/rankings/user/${userId}/nearby`, { range })
    } catch (error) {
      console.error('获取周围排名失败:', error)
      throw error
    }
  },

  /**
   * 获取排名统计
   * @returns {Promise} 排名统计数据
   */
  async getRankingStats() {
    try {
      return await apiService.get('/rankings/stats')
    } catch (error) {
      console.error('获取排名统计失败:', error)
      throw error
    }
  }
}