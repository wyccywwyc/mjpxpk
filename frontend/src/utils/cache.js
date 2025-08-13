import { storage, STORAGE_KEYS } from './storage'
import { networkManager } from './network'

/**
 * 缓存管理器
 */
class CacheManager {
  constructor() {
    this.cacheConfig = {
      // 缓存过期时间配置（毫秒）
      ttl: {
        userStats: 5 * 60 * 1000,      // 5分钟
        leaderboard: 3 * 60 * 1000,    // 3分钟
        userRanking: 2 * 60 * 1000,    // 2分钟
        gameStats: 10 * 60 * 1000,     // 10分钟
        userProfile: 30 * 60 * 1000,   // 30分钟
        gameHistory: 15 * 60 * 1000    // 15分钟
      },
      
      // 缓存策略
      strategies: {
        userStats: 'stale-while-revalidate',
        leaderboard: 'cache-first',
        userRanking: 'network-first',
        gameStats: 'cache-first',
        userProfile: 'stale-while-revalidate',
        gameHistory: 'cache-first'
      },
      
      // 最大缓存大小
      maxCacheSize: 50 * 1024 * 1024, // 50MB
      
      // 清理阈值
      cleanupThreshold: 0.8 // 80%
    }
    
    this.init()
  }

  init() {
    // 启动时清理过期缓存
    this.cleanupExpiredCache()
    
    // 定期清理缓存
    setInterval(() => {
      this.cleanupExpiredCache()
    }, 10 * 60 * 1000) // 每10分钟清理一次
  }

  /**
   * 获取缓存数据
   * @param {string} key - 缓存键
   * @param {string} type - 缓存类型
   * @returns {Object|null} 缓存数据
   */
  get(key, type = 'default') {
    try {
      const cacheKey = this.getCacheKey(key, type)
      const cached = storage.get(cacheKey)
      
      if (!cached) {
        return null
      }
      
      // 检查是否过期
      const ttl = this.cacheConfig.ttl[type] || 5 * 60 * 1000
      const isExpired = Date.now() - cached.timestamp > ttl
      
      if (isExpired) {
        // 根据策略处理过期缓存
        return this.handleExpiredCache(key, type, cached)
      }
      
      return cached.data
    } catch (error) {
      console.error('获取缓存失败:', error)
      return null
    }
  }

  /**
   * 设置缓存数据
   * @param {string} key - 缓存键
   * @param {*} data - 数据
   * @param {string} type - 缓存类型
   * @param {Object} options - 选项
   */
  set(key, data, type = 'default', options = {}) {
    try {
      const cacheKey = this.getCacheKey(key, type)
      const cacheData = {
        data,
        timestamp: Date.now(),
        type,
        size: this.calculateSize(data),
        ...options
      }
      
      // 检查缓存大小
      if (this.shouldCleanup()) {
        this.performCleanup()
      }
      
      storage.set(cacheKey, cacheData)
      
      console.log(`缓存已设置: ${cacheKey}, 大小: ${cacheData.size}字节`)
    } catch (error) {
      console.error('设置缓存失败:', error)
    }
  }

  /**
   * 删除缓存
   * @param {string} key - 缓存键
   * @param {string} type - 缓存类型
   */
  delete(key, type = 'default') {
    try {
      const cacheKey = this.getCacheKey(key, type)
      storage.remove(cacheKey)
    } catch (error) {
      console.error('删除缓存失败:', error)
    }
  }

  /**
   * 获取或设置缓存（带网络回退）
   * @param {string} key - 缓存键
   * @param {Function} fetcher - 数据获取函数
   * @param {string} type - 缓存类型
   * @param {Object} options - 选项
   */
  async getOrFetch(key, fetcher, type = 'default', options = {}) {
    const strategy = this.cacheConfig.strategies[type] || 'cache-first'
    
    switch (strategy) {
      case 'cache-first':
        return await this.cacheFirstStrategy(key, fetcher, type, options)
      
      case 'network-first':
        return await this.networkFirstStrategy(key, fetcher, type, options)
      
      case 'stale-while-revalidate':
        return await this.staleWhileRevalidateStrategy(key, fetcher, type, options)
      
      default:
        return await this.cacheFirstStrategy(key, fetcher, type, options)
    }
  }

  /**
   * 缓存优先策略
   */
  async cacheFirstStrategy(key, fetcher, type, options) {
    // 先尝试从缓存获取
    const cached = this.get(key, type)
    if (cached) {
      return cached
    }
    
    // 缓存未命中，从网络获取
    if (networkManager.checkConnection()) {
      try {
        const data = await fetcher()
        this.set(key, data, type, options)
        return data
      } catch (error) {
        console.error('网络获取失败:', error)
        throw error
      }
    } else {
      throw new Error('离线状态且无缓存数据')
    }
  }

  /**
   * 网络优先策略
   */
  async networkFirstStrategy(key, fetcher, type, options) {
    if (networkManager.checkConnection()) {
      try {
        const data = await fetcher()
        this.set(key, data, type, options)
        return data
      } catch (error) {
        console.error('网络获取失败，尝试使用缓存:', error)
        
        // 网络失败，尝试使用缓存（即使过期）
        const cached = this.get(key, type)
        if (cached) {
          return cached
        }
        
        throw error
      }
    } else {
      // 离线状态，使用缓存
      const cached = this.get(key, type)
      if (cached) {
        return cached
      }
      
      throw new Error('离线状态且无缓存数据')
    }
  }

  /**
   * 过期重新验证策略
   */
  async staleWhileRevalidateStrategy(key, fetcher, type, options) {
    const cached = this.get(key, type)
    
    // 如果有缓存，立即返回
    if (cached) {
      // 在后台更新缓存
      if (networkManager.checkConnection()) {
        fetcher().then(data => {
          this.set(key, data, type, options)
        }).catch(error => {
          console.error('后台更新缓存失败:', error)
        })
      }
      
      return cached
    }
    
    // 无缓存，从网络获取
    if (networkManager.checkConnection()) {
      try {
        const data = await fetcher()
        this.set(key, data, type, options)
        return data
      } catch (error) {
        console.error('网络获取失败:', error)
        throw error
      }
    } else {
      throw new Error('离线状态且无缓存数据')
    }
  }

  /**
   * 处理过期缓存
   */
  handleExpiredCache(key, type, cached) {
    const strategy = this.cacheConfig.strategies[type] || 'cache-first'
    
    if (strategy === 'stale-while-revalidate') {
      // 返回过期数据，但标记为过期
      return {
        ...cached.data,
        _isStale: true
      }
    }
    
    // 其他策略删除过期缓存
    this.delete(key, type)
    return null
  }

  /**
   * 获取缓存键
   */
  getCacheKey(key, type) {
    return `cache_${type}_${key}`
  }

  /**
   * 计算数据大小
   */
  calculateSize(data) {
    try {
      return new Blob([JSON.stringify(data)]).size
    } catch (error) {
      return 0
    }
  }

  /**
   * 检查是否需要清理
   */
  shouldCleanup() {
    const currentSize = this.getCurrentCacheSize()
    return currentSize > this.cacheConfig.maxCacheSize * this.cacheConfig.cleanupThreshold
  }

  /**
   * 获取当前缓存大小
   */
  getCurrentCacheSize() {
    let totalSize = 0
    
    try {
      const keys = Object.keys(localStorage)
      for (const key of keys) {
        if (key.startsWith('mahjong_game_cache_')) {
          const item = localStorage.getItem(key)
          if (item) {
            totalSize += item.length * 2 // UTF-16编码，每字符2字节
          }
        }
      }
    } catch (error) {
      console.error('计算缓存大小失败:', error)
    }
    
    return totalSize
  }

  /**
   * 执行清理
   */
  performCleanup() {
    try {
      const cacheItems = []
      const keys = Object.keys(localStorage)
      
      // 收集所有缓存项
      for (const key of keys) {
        if (key.startsWith('mahjong_game_cache_')) {
          try {
            const item = JSON.parse(localStorage.getItem(key))
            cacheItems.push({
              key,
              timestamp: item.timestamp,
              size: item.size || 0,
              type: item.type
            })
          } catch (error) {
            // 删除损坏的缓存项
            localStorage.removeItem(key)
          }
        }
      }
      
      // 按时间排序，删除最旧的项目
      cacheItems.sort((a, b) => a.timestamp - b.timestamp)
      
      let cleanedSize = 0
      const targetSize = this.cacheConfig.maxCacheSize * 0.5 // 清理到50%
      
      for (const item of cacheItems) {
        if (cleanedSize >= targetSize) break
        
        localStorage.removeItem(item.key)
        cleanedSize += item.size
      }
      
      console.log(`缓存清理完成，释放空间: ${cleanedSize}字节`)
    } catch (error) {
      console.error('缓存清理失败:', error)
    }
  }

  /**
   * 清理过期缓存
   */
  cleanupExpiredCache() {
    try {
      const keys = Object.keys(localStorage)
      let cleanedCount = 0
      
      for (const key of keys) {
        if (key.startsWith('mahjong_game_cache_')) {
          try {
            const item = JSON.parse(localStorage.getItem(key))
            const type = item.type || 'default'
            const ttl = this.cacheConfig.ttl[type] || 5 * 60 * 1000
            
            if (Date.now() - item.timestamp > ttl) {
              localStorage.removeItem(key)
              cleanedCount++
            }
          } catch (error) {
            // 删除损坏的缓存项
            localStorage.removeItem(key)
            cleanedCount++
          }
        }
      }
      
      if (cleanedCount > 0) {
        console.log(`清理过期缓存: ${cleanedCount}项`)
      }
    } catch (error) {
      console.error('清理过期缓存失败:', error)
    }
  }

  /**
   * 预热缓存
   * @param {Array} preloadList - 预加载列表
   */
  async warmupCache(preloadList) {
    for (const item of preloadList) {
      try {
        await this.getOrFetch(item.key, item.fetcher, item.type, item.options)
      } catch (error) {
        console.error(`预热缓存失败: ${item.key}`, error)
      }
    }
  }

  /**
   * 获取缓存统计
   */
  getCacheStats() {
    const stats = {
      totalSize: 0,
      itemCount: 0,
      typeStats: {},
      expiredCount: 0
    }
    
    try {
      const keys = Object.keys(localStorage)
      
      for (const key of keys) {
        if (key.startsWith('mahjong_game_cache_')) {
          try {
            const item = JSON.parse(localStorage.getItem(key))
            const type = item.type || 'default'
            const size = item.size || 0
            const ttl = this.cacheConfig.ttl[type] || 5 * 60 * 1000
            const isExpired = Date.now() - item.timestamp > ttl
            
            stats.totalSize += size
            stats.itemCount++
            
            if (isExpired) {
              stats.expiredCount++
            }
            
            if (!stats.typeStats[type]) {
              stats.typeStats[type] = { count: 0, size: 0 }
            }
            
            stats.typeStats[type].count++
            stats.typeStats[type].size += size
          } catch (error) {
            // 忽略损坏的项目
          }
        }
      }
    } catch (error) {
      console.error('获取缓存统计失败:', error)
    }
    
    return stats
  }

  /**
   * 清空所有缓存
   */
  clearAll() {
    try {
      const keys = Object.keys(localStorage)
      let clearedCount = 0
      
      for (const key of keys) {
        if (key.startsWith('mahjong_game_cache_')) {
          localStorage.removeItem(key)
          clearedCount++
        }
      }
      
      console.log(`清空所有缓存: ${clearedCount}项`)
    } catch (error) {
      console.error('清空缓存失败:', error)
    }
  }
}

export const cacheManager = new CacheManager()
export default cacheManager