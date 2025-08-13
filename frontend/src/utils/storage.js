/**
 * 本地存储工具类
 */
class LocalStorage {
  constructor() {
    this.prefix = 'mahjong_game_'
  }

  // 获取完整的key
  getKey(key) {
    return this.prefix + key
  }

  // 存储数据
  set(key, value) {
    try {
      const data = {
        value,
        timestamp: Date.now()
      }
      localStorage.setItem(this.getKey(key), JSON.stringify(data))
      return true
    } catch (error) {
      console.error('存储数据失败:', error)
      return false
    }
  }

  // 获取数据
  get(key) {
    try {
      const item = localStorage.getItem(this.getKey(key))
      if (!item) return null
      
      const data = JSON.parse(item)
      return data.value
    } catch (error) {
      console.error('获取数据失败:', error)
      return null
    }
  }

  // 删除数据
  remove(key) {
    try {
      localStorage.removeItem(this.getKey(key))
      return true
    } catch (error) {
      console.error('删除数据失败:', error)
      return false
    }
  }

  // 清空所有游戏相关数据
  clear() {
    try {
      const keys = Object.keys(localStorage)
      keys.forEach(key => {
        if (key.startsWith(this.prefix)) {
          localStorage.removeItem(key)
        }
      })
      return true
    } catch (error) {
      console.error('清空数据失败:', error)
      return false
    }
  }

  // 检查数据是否过期
  isExpired(key, maxAge = 24 * 60 * 60 * 1000) { // 默认24小时
    try {
      const item = localStorage.getItem(this.getKey(key))
      if (!item) return true
      
      const data = JSON.parse(item)
      return Date.now() - data.timestamp > maxAge
    } catch (error) {
      return true
    }
  }
}

export const storage = new LocalStorage()

// 游戏相关的存储键
export const STORAGE_KEYS = {
  // 用户相关
  CURRENT_USER: 'current_user',
  USER_STATS: 'user_stats',
  USER_PREFERENCES: 'user_preferences',
  REMEMBERED_USERNAME: 'remembered_username',
  
  // 游戏相关
  GAME_SESSION: 'game_session',
  OFFLINE_RECORDS: 'offline_records',
  
  // 排名相关
  LEADERBOARD_CACHE: 'leaderboard_cache',
  USER_RANKING_CACHE: 'user_ranking_cache',
  RANKING_STATS: 'ranking_stats',
  
  // 缓存相关
  SYNC_QUEUE: 'sync_queue',
  LAST_SYNC_TIME: 'last_sync_time'
}