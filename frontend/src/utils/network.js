import { ref } from 'vue'
import { ElMessage } from 'element-plus'

/**
 * 网络状态管理和数据同步
 */
class NetworkManager {
  constructor() {
    this.isOnline = ref(navigator.onLine)
    this.syncQueue = []
    this.isSync = false
    this.syncRetryCount = 0
    this.maxRetries = 3
    this.syncInterval = null
    this.heartbeatInterval = null
    
    // 同步配置
    this.syncConfig = {
      autoSyncInterval: 30000, // 30秒
      heartbeatInterval: 60000, // 1分钟
      maxQueueSize: 100,
      batchSize: 5
    }
    
    this.init()
    this.restoreSyncQueue()
  }

  init() {
    // 监听网络状态变化
    window.addEventListener('online', this.handleOnline.bind(this))
    window.addEventListener('offline', this.handleOffline.bind(this))
    
    // 监听页面可见性变化
    document.addEventListener('visibilitychange', this.handleVisibilityChange.bind(this))
    
    // 启动心跳检测
    this.startHeartbeat()
    
    // 如果在线，启动自动同步
    if (this.isOnline.value) {
      this.startAutoSync()
    }
    
    // 页面卸载前同步数据
    window.addEventListener('beforeunload', this.handleBeforeUnload.bind(this))
  }

  handleOnline() {
    this.isOnline.value = true
    this.syncRetryCount = 0
    ElMessage.success('网络连接已恢复')
    
    // 启动同步和自动同步
    this.startSync()
    this.startAutoSync()
  }

  handleOffline() {
    this.isOnline.value = false
    ElMessage.warning('网络连接已断开，将在离线模式下运行')
    
    // 停止自动同步
    this.stopAutoSync()
  }

  handleVisibilityChange() {
    if (document.visibilityState === 'visible' && this.isOnline.value) {
      // 页面重新可见时，检查是否需要同步
      this.checkAndSync()
    }
  }

  handleBeforeUnload() {
    // 页面卸载前尝试同步重要数据
    if (this.syncQueue.length > 0 && this.isOnline.value) {
      // 使用 sendBeacon 发送关键数据
      this.sendCriticalData()
    }
  }

  /**
   * 添加到同步队列
   * @param {Object} action - 同步动作
   * @param {string} action.type - 动作类型
   * @param {Object} action.data - 数据
   * @param {number} action.priority - 优先级 (1-5, 1最高)
   */
  addToSyncQueue(action) {
    // 检查队列大小
    if (this.syncQueue.length >= this.syncConfig.maxQueueSize) {
      // 移除最旧的低优先级项目
      this.cleanupQueue()
    }
    
    const queueItem = {
      ...action,
      timestamp: Date.now(),
      id: Math.random().toString(36).substr(2, 9),
      priority: action.priority || 3,
      retryCount: 0,
      maxRetries: action.maxRetries || 3
    }
    
    this.syncQueue.push(queueItem)
    
    // 按优先级排序
    this.syncQueue.sort((a, b) => a.priority - b.priority)
    
    // 保存到本地存储
    this.saveSyncQueue()
    
    console.log(`添加同步项目: ${action.type}, 队列长度: ${this.syncQueue.length}`)
  }

  /**
   * 清理队列
   */
  cleanupQueue() {
    // 保留高优先级和最近的项目
    this.syncQueue = this.syncQueue
      .filter(item => item.priority <= 2 || Date.now() - item.timestamp < 300000) // 5分钟内
      .slice(0, this.syncConfig.maxQueueSize - 10)
  }

  /**
   * 开始同步
   * @param {boolean} showMessage - 是否显示消息
   */
  async startSync(showMessage = true) {
    if (this.isSync || this.syncQueue.length === 0 || !this.isOnline.value) {
      return
    }

    this.isSync = true
    let successCount = 0
    let failCount = 0
    
    try {
      // 批量处理同步项目
      const batch = this.syncQueue.splice(0, this.syncConfig.batchSize)
      
      for (const action of batch) {
        try {
          await this.executeAction(action)
          successCount++
        } catch (error) {
          failCount++
          
          // 增加重试计数
          action.retryCount = (action.retryCount || 0) + 1
          
          // 如果未达到最大重试次数，重新加入队列
          if (action.retryCount < action.maxRetries) {
            this.syncQueue.unshift(action)
          } else {
            console.error(`同步项目最终失败: ${action.type}`, error)
          }
        }
      }
      
      // 保存更新后的队列
      this.saveSyncQueue()
      
      if (showMessage && successCount > 0) {
        if (failCount === 0) {
          ElMessage.success(`数据同步完成 (${successCount}项)`)
        } else {
          ElMessage.warning(`部分数据同步完成 (成功${successCount}项，失败${failCount}项)`)
        }
      }
      
      // 如果还有待同步项目，继续同步
      if (this.syncQueue.length > 0) {
        setTimeout(() => this.startSync(false), 2000)
      }
      
    } catch (error) {
      console.error('同步过程失败:', error)
      if (showMessage) {
        ElMessage.error('数据同步失败，将稍后重试')
      }
    } finally {
      this.isSync = false
    }
  }

  // 执行同步动作
  async executeAction(action) {
    try {
      switch (action.type) {
        case 'USER_REGISTER':
          await this.syncUserRegistration(action.data)
          break
        case 'GAME_RECORD':
          await this.syncGameRecord(action.data)
          break
        case 'USER_STATS':
          await this.syncUserStats(action.data)
          break
        default:
          console.warn('未知的同步动作类型:', action.type)
      }
    } catch (error) {
      // 如果同步失败，重新加入队列
      this.syncQueue.push(action)
      throw error
    }
  }

  // 同步用户注册
  async syncUserRegistration(data) {
    try {
      const { userApi } = await import('@/api/user')
      await userApi.registerUser(data.data)
      console.log('用户注册同步成功:', data)
    } catch (error) {
      console.error('用户注册同步失败:', error)
      throw error
    }
  }

  // 同步游戏记录
  async syncGameRecord(data) {
    try {
      const { gameApi } = await import('@/api/game')
      
      switch (data.url) {
        case '/game/start':
          await gameApi.startGame(data.data)
          break
        case '/game/record-attempt':
          await gameApi.recordAttempt(data.data)
          break
        case '/game/complete':
          await gameApi.completeGame(data.data)
          break
        default:
          console.warn('未知的游戏记录同步类型:', data.url)
      }
      
      console.log('游戏记录同步成功:', data)
    } catch (error) {
      console.error('游戏记录同步失败:', error)
      throw error
    }
  }

  // 同步用户统计
  async syncUserStats(data) {
    try {
      const { userApi } = await import('@/api/user')
      await userApi.getUserStats(data.data.userId)
      console.log('用户统计同步成功:', data)
    } catch (error) {
      console.error('用户统计同步失败:', error)
      throw error
    }
  }

  // 检查网络状态
  checkConnection() {
    return this.isOnline.value
  }

  /**
   * 启动自动同步
   */
  startAutoSync() {
    if (this.syncInterval) return
    
    this.syncInterval = setInterval(() => {
      if (this.isOnline.value && this.syncQueue.length > 0) {
        this.startSync(false)
      }
    }, this.syncConfig.autoSyncInterval)
  }

  /**
   * 停止自动同步
   */
  stopAutoSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
      this.syncInterval = null
    }
  }

  /**
   * 启动心跳检测
   */
  startHeartbeat() {
    if (this.heartbeatInterval) return
    
    this.heartbeatInterval = setInterval(async () => {
      await this.checkNetworkStatus()
    }, this.syncConfig.heartbeatInterval)
  }

  /**
   * 停止心跳检测
   */
  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval)
      this.heartbeatInterval = null
    }
  }

  /**
   * 检查网络状态
   */
  async checkNetworkStatus() {
    try {
      // 发送轻量级请求检查网络
      const response = await fetch('/api/health', { 
        method: 'HEAD',
        cache: 'no-cache'
      })
      
      const isOnline = response.ok
      
      if (isOnline !== this.isOnline.value) {
        if (isOnline) {
          this.handleOnline()
        } else {
          this.handleOffline()
        }
      }
    } catch (error) {
      if (this.isOnline.value) {
        this.handleOffline()
      }
    }
  }

  /**
   * 检查并同步
   */
  async checkAndSync() {
    if (this.syncQueue.length > 0 && this.isOnline.value) {
      await this.startSync(false)
    }
  }

  /**
   * 发送关键数据
   */
  sendCriticalData() {
    const criticalItems = this.syncQueue.filter(item => item.priority <= 2)
    
    for (const item of criticalItems) {
      try {
        const data = JSON.stringify(item)
        navigator.sendBeacon('/api/sync/critical', data)
      } catch (error) {
        console.error('发送关键数据失败:', error)
      }
    }
  }

  /**
   * 保存同步队列到本地存储
   */
  saveSyncQueue() {
    try {
      const { storage, STORAGE_KEYS } = require('./storage')
      storage.set(STORAGE_KEYS.SYNC_QUEUE, this.syncQueue)
    } catch (error) {
      console.error('保存同步队列失败:', error)
    }
  }

  /**
   * 从本地存储恢复同步队列
   */
  restoreSyncQueue() {
    try {
      const { storage, STORAGE_KEYS } = require('./storage')
      const savedQueue = storage.get(STORAGE_KEYS.SYNC_QUEUE) || []
      
      // 过滤过期项目（超过24小时）
      const validItems = savedQueue.filter(item => 
        Date.now() - item.timestamp < 24 * 60 * 60 * 1000
      )
      
      this.syncQueue = validItems
      console.log(`恢复同步队列: ${validItems.length}项`)
    } catch (error) {
      console.error('恢复同步队列失败:', error)
    }
  }

  /**
   * 获取同步队列状态
   */
  getSyncStatus() {
    return {
      isOnline: this.isOnline.value,
      queueLength: this.syncQueue.length,
      isSync: this.isSync,
      syncRetryCount: this.syncRetryCount,
      lastSyncTime: this.getLastSyncTime()
    }
  }

  /**
   * 获取最后同步时间
   */
  getLastSyncTime() {
    try {
      const { storage, STORAGE_KEYS } = require('./storage')
      return storage.get(STORAGE_KEYS.LAST_SYNC_TIME)
    } catch (error) {
      return null
    }
  }

  /**
   * 设置最后同步时间
   */
  setLastSyncTime() {
    try {
      const { storage, STORAGE_KEYS } = require('./storage')
      storage.set(STORAGE_KEYS.LAST_SYNC_TIME, Date.now())
    } catch (error) {
      console.error('设置最后同步时间失败:', error)
    }
  }

  /**
   * 清理网络管理器
   */
  cleanup() {
    this.stopAutoSync()
    this.stopHeartbeat()
    
    window.removeEventListener('online', this.handleOnline)
    window.removeEventListener('offline', this.handleOffline)
    document.removeEventListener('visibilitychange', this.handleVisibilityChange)
    window.removeEventListener('beforeunload', this.handleBeforeUnload)
  }
}

export const networkManager = new NetworkManager()