import { apiService } from './index'
import { ElMessage } from 'element-plus'

/**
 * 用户相关API服务
 */
export const userApi = {
  /**
   * 用户注册
   * @param {Object} data - 注册数据
   * @param {string} data.username - 用户名
   * @param {string} data.displayName - 显示名称
   * @returns {Promise} 注册结果
   */
  async registerUser(data) {
    try {
      const result = await apiService.post('/users/register', data)
      ElMessage.success(`欢迎 ${data.username}！开始游戏吧！`)
      return result
    } catch (error) {
      console.error('用户注册失败:', error)
      ElMessage.error('用户注册失败: ' + error.message)
      throw error
    }
  },

  /**
   * 创建匿名用户
   * @returns {Promise} 匿名用户信息
   */
  async createAnonymousUser() {
    try {
      return await apiService.post('/users/anonymous')
    } catch (error) {
      console.error('创建匿名用户失败:', error)
      throw error
    }
  },

  /**
   * 根据ID获取用户信息
   * @param {number} userId - 用户ID
   * @returns {Promise} 用户信息
   */
  async getUserById(userId) {
    try {
      return await apiService.get(`/users/${userId}`)
    } catch (error) {
      console.error('获取用户信息失败:', error)
      throw error
    }
  },

  /**
   * 获取用户统计信息
   * @param {number} userId - 用户ID
   * @returns {Promise} 用户统计数据
   */
  async getUserStats(userId) {
    try {
      return await apiService.get(`/users/${userId}/stats`)
    } catch (error) {
      console.error('获取用户统计失败:', error)
      throw error
    }
  },

  /**
   * 检查用户名是否可用
   * @param {string} username - 用户名
   * @returns {Promise<boolean>} 是否可用
   */
  async checkUsernameAvailable(username) {
    try {
      const result = await apiService.get('/users/check-username', { username })
      return result.data
    } catch (error) {
      console.error('检查用户名可用性失败:', error)
      return false
    }
  },

  /**
   * 根据用户名获取用户
   * @param {string} username - 用户名
   * @returns {Promise} 用户信息
   */
  async getUserByUsername(username) {
    try {
      return await apiService.get(`/users/by-username/${username}`)
    } catch (error) {
      console.error('根据用户名获取用户失败:', error)
      throw error
    }
  },

  /**
   * 批量获取用户信息
   * @param {Array<number>} userIds - 用户ID数组
   * @returns {Promise} 用户信息数组
   */
  async getBatchUsers(userIds) {
    try {
      const requests = userIds.map(id => ({
        method: 'GET',
        url: `/users/${id}`
      }))

      const results = await apiService.batchRequest(requests)
      return results.map(result =>
        result.status === 'fulfilled' ? result.value.data : null
      ).filter(Boolean)
    } catch (error) {
      console.error('批量获取用户信息失败:', error)
      throw error
    }
  },

  /**
   * 更新用户信息
   * @param {number} userId - 用户ID
   * @param {Object} data - 更新数据
   * @returns {Promise} 更新结果
   */
  async updateUser(userId, data) {
    try {
      const result = await apiService.put(`/users/${userId}`, data)
      return result
    } catch (error) {
      console.error('更新用户信息失败:', error)
      throw error
    }
  }
}