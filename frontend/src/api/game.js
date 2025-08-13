import { apiService } from './index'
import { ElMessage } from 'element-plus'

/**
 * 游戏相关API服务
 */
export const gameApi = {
  /**
   * 开始游戏
   * @param {Object} data - 游戏开始数据
   * @param {number} data.userId - 用户ID
   * @param {string} data.gameType - 游戏类型
   * @returns {Promise} 游戏会话信息
   */
  async startGame(data) {
    try {
      return await apiService.post('/game/start', data)
    } catch (error) {
      console.error('开始游戏失败:', error)
      throw error
    }
  },

  /**
   * 记录游戏尝试
   * @param {Object} data - 尝试数据
   * @param {string} data.sessionId - 会话ID
   * @param {Array} data.currentOrder - 当前排序
   * @param {number} data.attemptNumber - 尝试次数
   * @returns {Promise} 尝试结果
   */
  async recordAttempt(data) {
    try {
      return await apiService.post('/game/record-attempt', data)
    } catch (error) {
      console.error('记录游戏尝试失败:', error)
      throw error
    }
  },

  /**
   * 完成游戏
   * @param {Object} data - 游戏完成数据
   * @param {string} data.sessionId - 会话ID
   * @param {number} data.totalAttempts - 总尝试次数
   * @param {boolean} data.isCompleted - 是否完成
   * @param {number} data.duration - 游戏时长
   * @returns {Promise} 游戏结果
   */
  async completeGame(data) {
    try {
      const result = await apiService.post('/game/complete', data)
      if (data.isCompleted) {
        ElMessage.success(`恭喜完成游戏！用时 ${data.totalAttempts} 次尝试`)
      }
      return result
    } catch (error) {
      console.error('完成游戏失败:', error)
      throw error
    }
  },

  /**
   * 获取游戏会话信息
   * @param {string} sessionId - 会话ID
   * @returns {Promise} 会话信息
   */
  async getGameSession(sessionId) {
    try {
      return await apiService.get(`/game/session/${sessionId}`)
    } catch (error) {
      console.error('获取游戏会话失败:', error)
      throw error
    }
  },

  /**
   * 暂停游戏
   * @param {string} sessionId - 会话ID
   * @returns {Promise} 暂停结果
   */
  async pauseGame(sessionId) {
    try {
      return await apiService.post(`/game/pause/${sessionId}`)
    } catch (error) {
      console.error('暂停游戏失败:', error)
      throw error
    }
  },

  /**
   * 恢复游戏
   * @param {string} sessionId - 会话ID
   * @returns {Promise} 恢复结果
   */
  async resumeGame(sessionId) {
    try {
      return await apiService.post(`/game/resume/${sessionId}`)
    } catch (error) {
      console.error('恢复游戏失败:', error)
      throw error
    }
  },

  /**
   * 放弃游戏
   * @param {string} sessionId - 会话ID
   * @returns {Promise} 放弃结果
   */
  async abandonGame(sessionId) {
    try {
      return await apiService.post(`/game/abandon/${sessionId}`)
    } catch (error) {
      console.error('放弃游戏失败:', error)
      throw error
    }
  },

  /**
   * 获取游戏统计
   * @param {number} userId - 用户ID
   * @param {string} period - 统计周期 (day/week/month)
   * @returns {Promise} 游戏统计数据
   */
  async getGameStats(userId, period = 'week') {
    try {
      return await apiService.get(`/game/stats/${userId}`, { period })
    } catch (error) {
      console.error('获取游戏统计失败:', error)
      throw error
    }
  },

  /**
   * 获取游戏记录
   * @param {number} userId - 用户ID
   * @param {number} page - 页码
   * @param {number} size - 每页大小
   * @returns {Promise} 游戏记录数据
   */
  async getGameRecords(userId, page = 1, size = 10) {
    try {
      return await apiService.get(`/game/records/${userId}`, { page, size })
    } catch (error) {
      console.error('获取游戏记录失败:', error)
      throw error
    }
  }
}