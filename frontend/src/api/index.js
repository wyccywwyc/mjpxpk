import axios from 'axios'
import { ElMessage } from 'element-plus'
import { networkManager } from '@/utils/network'

/**
 * API配置和拦截器设置
 */
class ApiService {
  constructor() {
    this.api = axios.create({
      baseURL: '/api',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json'
      }
    })

    this.setupInterceptors()
    this.retryConfig = {
      maxRetries: 3,
      retryDelay: 1000,
      retryCondition: (error) => {
        return error.code === 'NETWORK_ERROR' || 
               error.response?.status >= 500 ||
               error.code === 'ECONNABORTED'
      }
    }
  }

  setupInterceptors() {
    // 请求拦截器
    this.api.interceptors.request.use(
      (config) => {
        // 添加请求时间戳
        config.metadata = { startTime: new Date() }
        
        // 如果离线，将请求加入同步队列
        if (!networkManager.checkConnection()) {
          this.handleOfflineRequest(config)
          return Promise.reject(new Error('OFFLINE_MODE'))
        }

        return config
      },
      (error) => {
        return Promise.reject(error)
      }
    )

    // 响应拦截器
    this.api.interceptors.response.use(
      (response) => {
        // 记录响应时间
        const endTime = new Date()
        const duration = endTime - response.config.metadata.startTime
        console.log(`API请求耗时: ${duration}ms - ${response.config.url}`)

        const { data } = response
        if (data.code === 200) {
          return data
        } else {
          throw new Error(data.message || '请求失败')
        }
      },
      (error) => {
        return this.handleResponseError(error)
      }
    )
  }

  /**
   * 处理离线请求
   */
  handleOfflineRequest(config) {
    const offlineAction = {
      type: this.getActionType(config),
      method: config.method,
      url: config.url,
      data: config.data,
      params: config.params
    }
    
    networkManager.addToSyncQueue(offlineAction)
    ElMessage.warning('当前离线，请求已加入同步队列')
  }

  /**
   * 获取动作类型
   */
  getActionType(config) {
    if (config.url.includes('/users/register')) return 'USER_REGISTER'
    if (config.url.includes('/game/')) return 'GAME_RECORD'
    if (config.url.includes('/users/') && config.url.includes('/stats')) return 'USER_STATS'
    return 'GENERAL'
  }

  /**
   * 处理响应错误
   */
  async handleResponseError(error) {
    const { config } = error
    
    // 如果没有配置或已达到最大重试次数
    if (!config || config.__retryCount >= this.retryConfig.maxRetries) {
      this.showErrorMessage(error)
      return Promise.reject(error)
    }

    // 检查是否应该重试
    if (!this.retryConfig.retryCondition(error)) {
      this.showErrorMessage(error)
      return Promise.reject(error)
    }

    // 增加重试计数
    config.__retryCount = config.__retryCount || 0
    config.__retryCount += 1

    // 计算延迟时间（指数退避）
    const delay = this.retryConfig.retryDelay * Math.pow(2, config.__retryCount - 1)
    
    console.log(`API请求失败，${delay}ms后进行第${config.__retryCount}次重试:`, error.message)

    // 延迟后重试
    await new Promise(resolve => setTimeout(resolve, delay))
    return this.api(config)
  }

  /**
   * 显示错误消息
   */
  showErrorMessage(error) {
    let message = '网络错误'
    
    if (error.response) {
      const status = error.response.status
      const data = error.response.data
      
      switch (status) {
        case 400:
          message = data.message || '请求参数错误'
          break
        case 401:
          message = '未授权访问'
          break
        case 403:
          message = '访问被拒绝'
          break
        case 404:
          message = '请求的资源不存在'
          break
        case 500:
          message = '服务器内部错误'
          break
        default:
          message = data.message || `请求失败 (${status})`
      }
    } else if (error.code === 'ECONNABORTED') {
      message = '请求超时，请检查网络连接'
    } else if (error.message === 'OFFLINE_MODE') {
      return // 离线模式不显示错误
    } else {
      message = error.message || '网络连接失败'
    }

    ElMessage.error(message)
  }

  /**
   * 通用请求方法
   */
  async request(config) {
    try {
      return await this.api(config)
    } catch (error) {
      throw error
    }
  }

  /**
   * GET请求
   */
  get(url, params = {}, config = {}) {
    return this.request({
      method: 'GET',
      url,
      params,
      ...config
    })
  }

  /**
   * POST请求
   */
  post(url, data = {}, config = {}) {
    return this.request({
      method: 'POST',
      url,
      data,
      ...config
    })
  }

  /**
   * PUT请求
   */
  put(url, data = {}, config = {}) {
    return this.request({
      method: 'PUT',
      url,
      data,
      ...config
    })
  }

  /**
   * DELETE请求
   */
  delete(url, config = {}) {
    return this.request({
      method: 'DELETE',
      url,
      ...config
    })
  }

  /**
   * 批量请求
   */
  async batchRequest(requests) {
    try {
      const promises = requests.map(req => this.request(req))
      return await Promise.allSettled(promises)
    } catch (error) {
      console.error('批量请求失败:', error)
      throw error
    }
  }

  /**
   * 取消请求
   */
  cancelRequest(source) {
    if (source) {
      source.cancel('请求被取消')
    }
  }

  /**
   * 创建取消令牌
   */
  createCancelToken() {
    return axios.CancelToken.source()
  }
}

export const apiService = new ApiService()
export default apiService