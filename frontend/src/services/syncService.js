import { networkManager } from '@/utils/network'
import { cacheManager } from '@/utils/cache'
import { storage, STORAGE_KEYS } from '@/utils/storage'
import { ElMessage } from 'element-plus'

/**
 * 数据同步服务
 */
class SyncService {
  constructor() {
    this.syncStatus = {
      isActive: false,
      lastSyncTime: null,
      pendingOperations: 0,
      errors: []
    }
    
    this.syncConfig = {
      batchSize: 10,
      retryDelay: 2000,
      maxRetries: 3,
      syncInterval: 30000 // 30秒
    }
    
    this.syncTimer = null
    this.init()
  }

  init() {
    // 监听网络状态变化
    this.setupNetworkListeners()
    
    // 启动定期同步
    this.startPeriodicSync()
    
    // 页面可见性变化时同步
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.syncAll()
      }
    })
  }

  /**
   * 设置网络监听器
   */
  setupNetworkListeners() {
    // 网络恢复时自动同步
    window.addEventListener('online', () => {
      setTimeout(() => {
        this.syncAll()
      }, 1000)
    })
  }

  /**
   * 启动定期同步
   */
  startPeriodicSync() {
    if (this.syncTimer) return
    
    this.syncTimer = setInterval(() => {
      if (networkManager.checkConnection() && !this.syncStatus.isActive) {
        this.syncAll(false) // 静默同步
      }
    }, this.syncConfig.syncInterval)
  }

  /**
   * 停止定期同步
   */
  stopPeriodicSync() {
    if (this.syncTimer) {
      clearInterval(this.syncTimer)
      this.syncTimer = null
    }
  }

  /**
   * 同步所有数据
   * @param {boolean} showMessage - 是否显示消息
   */
  async syncAll(showMessage = true) {
    if (this.syncStatus.isActive || !networkManager.checkConnection()) {
      return
    }

    this.syncStatus.isActive = true
    this.syncStatus.pendingOperations = 0
    this.syncStatus.errors = []

    try {
      if (showMessage) {
        ElMessage.info('开始同步数据...')
      }

      // 并行执行各种同步操作
      const syncPromises = [
        this.syncUserData(),
        this.syncGameRecords(),
        this.syncRankingData(),
        this.syncOfflineQueue()
      ]

      const results = await Promise.allSettled(syncPromises)
      
      // 统计结果
      let successCount = 0
      let errorCount = 0
      
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          successCount++
        } else {
          errorCount++
          this.syncStatus.errors.push({
            operation: ['用户数据', '游戏记录', '排名数据', '离线队列'][index],
            error: result.reason
          })
        }
      })

      this.syncStatus.lastSyncTime = Date.now()
      storage.set(STORAGE_KEYS.LAST_SYNC_TIME, this.syncStatus.lastSyncTime)

      if (showMessage) {
        if (errorCount === 0) {
          ElMessage.success('数据同步完成')
        } else {
          ElMessage.warning(`数据同步完成，但有${errorCount}个错误`)
        }
      }

    } catch (error) {
      console.error('同步过程失败:', error)
      if (showMessage) {
        ElMessage.error('数据同步失败')
      }
    } finally {
      this.syncStatus.isActive = false
    }
  }

  /**
   * 同步用户数据
   */
  async syncUserData() {
    try {
      // 动态导入避免循环依赖
      const { useUserStore } = await import('@/stores/user')
      const userStore = useUserStore()

      if (userStore.currentUser) {
        // 同步临时用户
        if (userStore.currentUser.isTemporary) {
          await userStore.syncTemporaryUser()
        }

        // 刷新用户统计
        await userStore.loadUserStats()
      }

      console.log('用户数据同步完成')
    } catch (error) {
      console.error('用户数据同步失败:', error)
      throw error
    }
  }

  /**
   * 同步游戏记录
   */
  async syncGameRecords() {
    try {
      const { useGameStore } = await import('@/stores/game')
      const gameStore = useGameStore()

      // 同步离线游戏记录
      await gameStore.syncOfflineRecords()

      console.log('游戏记录同步完成')
    } catch (error) {
      console.error('游戏记录同步失败:', error)
      throw error
    }
  }

  /**
   * 同步排名数据
   */
  async syncRankingData() {
    try {
      const { useRankingStore } = await import('@/stores/ranking')
      const { useUserStore } = await import('@/stores/user')
      
      const rankingStore = useRankingStore()
      const userStore = useUserStore()

      // 刷新排行榜（如果需要）
      if (rankingStore.leaderboardNeedsRefresh) {
        await rankingStore.getLeaderboard(
          rankingStore.leaderboard.currentPage,
          rankingStore.leaderboard.pageSize,
          true
        )
      }

      // 刷新用户排名（如果有用户且需要）
      if (userStore.currentUser && rankingStore.userRankingNeedsRefresh) {
        await rankingStore.getUserRanking(userStore.currentUser.id, true)
      }

      console.log('排名数据同步完成')
    } catch (error) {
      console.error('排名数据同步失败:', error)
      throw error
    }
  }

  /**
   * 同步离线队列
   */
  async syncOfflineQueue() {
    try {
      await networkManager.startSync(false)
      console.log('离线队列同步完成')
    } catch (error) {
      console.error('离线队列同步失败:', error)
      throw error
    }
  }

  /**
   * 强制刷新所有缓存
   */
  async forceRefreshAll() {
    try {
      // 清除所有缓存
      cacheManager.clearAll()
      
      // 重新同步所有数据
      await this.syncAll(true)
      
      ElMessage.success('所有数据已刷新')
    } catch (error) {
      console.error('强制刷新失败:', error)
      ElMessage.error('数据刷新失败')
    }
  }

  /**
   * 获取同步状态
   */
  getSyncStatus() {
    return {
      ...this.syncStatus,
      networkStatus: networkManager.getSyncStatus(),
      cacheStats: cacheManager.getCacheStats()
    }
  }

  /**
   * 手动触发特定类型的同步
   * @param {string} type - 同步类型
   */
  async syncSpecific(type) {
    if (this.syncStatus.isActive || !networkManager.checkConnection()) {
      return
    }

    try {
      switch (type) {
        case 'user':
          await this.syncUserData()
          break
        case 'game':
          await this.syncGameRecords()
          break
        case 'ranking':
          await this.syncRankingData()
          break
        case 'queue':
          await this.syncOfflineQueue()
          break
        default:
          throw new Error(`未知的同步类型: ${type}`)
      }

      ElMessage.success(`${type}数据同步完成`)
    } catch (error) {
      console.error(`${type}数据同步失败:`, error)
      ElMessage.error(`${type}数据同步失败`)
    }
  }

  /**
   * 预加载关键数据
   */
  async preloadCriticalData() {
    try {
      const { useUserStore } = await import('@/stores/user')
      const { useRankingStore } = await import('@/stores/ranking')
      
      const userStore = useUserStore()
      const rankingStore = useRankingStore()

      const preloadTasks = []

      // 如果有用户，预加载用户相关数据
      if (userStore.currentUser) {
        preloadTasks.push(
          cacheManager.getOrFetch(
            `user_stats_${userStore.currentUser.id}`,
            () => userStore.loadUserStats(),
            'userStats'
          )
        )

        preloadTasks.push(
          cacheManager.getOrFetch(
            `user_ranking_${userStore.currentUser.id}`,
            () => rankingStore.getUserRanking(userStore.currentUser.id),
            'userRanking'
          )
        )
      }

      // 预加载排行榜
      preloadTasks.push(
        cacheManager.getOrFetch(
          'leaderboard_1_20',
          () => rankingStore.getLeaderboard(1, 20),
          'leaderboard'
        )
      )

      await Promise.allSettled(preloadTasks)
      console.log('关键数据预加载完成')
    } catch (error) {
      console.error('预加载关键数据失败:', error)
    }
  }

  /**
   * 清理和重置
   */
  cleanup() {
    this.stopPeriodicSync()
    this.syncStatus.isActive = false
    this.syncStatus.errors = []
  }

  /**
   * 检查数据一致性
   */
  async checkDataConsistency() {
    const issues = []

    try {
      // 检查用户数据一致性
      const { useUserStore } = await import('@/stores/user')
      const userStore = useUserStore()

      if (userStore.currentUser) {
        const localStats = userStore.userStats
        const cachedStats = cacheManager.get(`user_stats_${userStore.currentUser.id}`, 'userStats')
        
        if (cachedStats && localStats.totalGames !== cachedStats.totalGames) {
          issues.push({
            type: 'user_stats_mismatch',
            message: '用户统计数据不一致'
          })
        }
      }

      // 检查离线记录
      const offlineRecords = storage.get(STORAGE_KEYS.OFFLINE_RECORDS) || []
      const unsyncedCount = offlineRecords.filter(record => !record.synced).length
      
      if (unsyncedCount > 0) {
        issues.push({
          type: 'unsynced_records',
          message: `有${unsyncedCount}条记录未同步`,
          count: unsyncedCount
        })
      }

      return issues
    } catch (error) {
      console.error('检查数据一致性失败:', error)
      return [{ type: 'check_failed', message: '一致性检查失败' }]
    }
  }
}

export const syncService = new SyncService()
export default syncService