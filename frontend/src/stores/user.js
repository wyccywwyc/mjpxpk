import { defineStore } from 'pinia'
import { userApi } from '@/api/user'
import { storage, STORAGE_KEYS } from '@/utils/storage'
import { networkManager } from '@/utils/network'
import { ElMessage } from 'element-plus'

export const useUserStore = defineStore('user', {
  state: () => ({
    // 当前用户信息
    currentUser: null,
    isLoggedIn: false,
    isAnonymous: false,
    
    // 用户统计
    userStats: {
      totalGames: 0,
      bestScore: null,
      avgAttempts: 0,
      currentRank: null,
      totalPlayTime: 0,
      completionRate: 0
    },
    
    // 用户偏好设置
    preferences: {
      rememberUsername: true,
      showRankingNotifications: true,
      enableSoundEffects: true,
      theme: 'light'
    },
    
    // 加载状态
    loading: {
      registration: false,
      stats: false,
      preferences: false
    }
  }),

  getters: {
    // 获取用户显示名称
    displayName: (state) => {
      if (!state.currentUser) return '游客'
      return state.currentUser.displayName || state.currentUser.username || '游客'
    },
    
    // 检查是否为新用户
    isNewUser: (state) => {
      return state.userStats.totalGames === 0
    },
    
    // 获取用户等级（基于游戏次数）
    userLevel: (state) => {
      const games = state.userStats.totalGames
      if (games < 5) return { level: 1, name: '新手' }
      if (games < 20) return { level: 2, name: '熟练' }
      if (games < 50) return { level: 3, name: '专家' }
      if (games < 100) return { level: 4, name: '大师' }
      return { level: 5, name: '传奇' }
    },
    
    // 检查是否需要同步数据
    needsSync: (state) => {
      const offlineRecords = storage.get(STORAGE_KEYS.OFFLINE_RECORDS) || []
      return offlineRecords.some(record => !record.synced)
    }
  },

  actions: {
    /**
     * 用户注册
     * @param {Object} userData - 用户数据
     * @param {string} userData.username - 用户名
     * @param {string} userData.displayName - 显示名称
     */
    async registerUser(userData) {
      this.loading.registration = true
      
      try {
        // 检查网络连接
        if (!networkManager.checkConnection()) {
          // 离线模式：创建临时用户
          const tempUser = {
            id: 'temp_' + Date.now(),
            username: userData.username,
            displayName: userData.displayName,
            isTemporary: true,
            createdAt: new Date().toISOString()
          }
          
          this.setCurrentUser(tempUser, true)
          
          // 添加到同步队列
          networkManager.addToSyncQueue({
            type: 'USER_REGISTER',
            data: userData
          })
          
          ElMessage.warning('当前离线，用户信息将在网络恢复后同步')
          return tempUser
        }
        
        // 在线模式：直接注册
        const result = await userApi.registerUser(userData)
        const user = result.data
        
        this.setCurrentUser(user, false)
        await this.loadUserStats()
        
        return user
      } catch (error) {
        console.error('用户注册失败:', error)
        throw error
      } finally {
        this.loading.registration = false
      }
    },

    /**
     * 创建匿名用户
     */
    async createAnonymousUser() {
      try {
        const anonymousData = {
          username: `游客_${Date.now().toString().slice(-6)}`,
          displayName: '匿名用户',
          isAnonymous: true
        }
        
        if (networkManager.checkConnection()) {
          const result = await userApi.createAnonymousUser()
          const user = result.data
          this.setCurrentUser(user, true)
          return user
        } else {
          // 离线模式创建本地匿名用户
          const tempUser = {
            id: 'anon_' + Date.now(),
            ...anonymousData,
            isTemporary: true,
            createdAt: new Date().toISOString()
          }
          
          this.setCurrentUser(tempUser, true)
          return tempUser
        }
      } catch (error) {
        console.error('创建匿名用户失败:', error)
        throw error
      }
    },

    /**
     * 设置当前用户
     * @param {Object} user - 用户对象
     * @param {boolean} isAnonymous - 是否为匿名用户
     */
    setCurrentUser(user, isAnonymous = false) {
      this.currentUser = user
      this.isLoggedIn = true
      this.isAnonymous = isAnonymous
      
      // 保存到本地存储
      storage.set(STORAGE_KEYS.CURRENT_USER, {
        ...user,
        isAnonymous,
        lastLoginTime: Date.now()
      })
      
      // 如果记住用户名选项开启，保存用户名
      if (this.preferences.rememberUsername && !isAnonymous) {
        storage.set(STORAGE_KEYS.REMEMBERED_USERNAME, user.username)
      }
    },

    /**
     * 从本地存储恢复用户信息
     */
    restoreUserFromStorage() {
      const userData = storage.get(STORAGE_KEYS.CURRENT_USER)
      
      if (userData) {
        this.currentUser = userData
        this.isLoggedIn = true
        this.isAnonymous = userData.isAnonymous || false
        
        // 恢复用户偏好
        this.loadPreferences()
        
        // 如果不是临时用户且在线，尝试加载最新统计
        if (!userData.isTemporary && networkManager.checkConnection()) {
          this.loadUserStats().catch(console.error)
        }
        
        return true
      }
      
      return false
    },

    /**
     * 加载用户统计信息
     */
    async loadUserStats() {
      if (!this.currentUser || this.currentUser.isTemporary) {
        return
      }
      
      this.loading.stats = true
      
      try {
        const result = await userApi.getUserStats(this.currentUser.id)
        this.userStats = {
          ...this.userStats,
          ...result.data
        }
        
        // 缓存统计数据
        storage.set(STORAGE_KEYS.USER_STATS, {
          ...this.userStats,
          lastUpdated: Date.now()
        })
      } catch (error) {
        console.error('加载用户统计失败:', error)
        
        // 尝试从缓存加载
        const cachedStats = storage.get(STORAGE_KEYS.USER_STATS)
        if (cachedStats && !storage.isExpired(STORAGE_KEYS.USER_STATS, 30 * 60 * 1000)) {
          this.userStats = cachedStats
        }
      } finally {
        this.loading.stats = false
      }
    },

    /**
     * 更新用户统计（本地）
     * @param {Object} gameResult - 游戏结果
     */
    updateLocalStats(gameResult) {
      if (!gameResult) return
      
      this.userStats.totalGames += 1
      
      if (gameResult.isCompleted) {
        const attempts = gameResult.attemptCount
        
        // 更新最佳成绩
        if (!this.userStats.bestScore || attempts < this.userStats.bestScore) {
          this.userStats.bestScore = attempts
        }
        
        // 更新平均尝试次数
        const totalAttempts = (this.userStats.avgAttempts * (this.userStats.totalGames - 1)) + attempts
        this.userStats.avgAttempts = Math.round((totalAttempts / this.userStats.totalGames) * 100) / 100
        
        // 更新完成率
        const completedGames = this.userStats.totalGames * (this.userStats.completionRate / 100) + 1
        this.userStats.completionRate = Math.round((completedGames / this.userStats.totalGames) * 100)
      }
      
      // 保存到本地存储
      storage.set(STORAGE_KEYS.USER_STATS, {
        ...this.userStats,
        lastUpdated: Date.now()
      })
    },

    /**
     * 加载用户偏好设置
     */
    loadPreferences() {
      const savedPreferences = storage.get(STORAGE_KEYS.USER_PREFERENCES)
      if (savedPreferences) {
        this.preferences = {
          ...this.preferences,
          ...savedPreferences
        }
      }
    },

    /**
     * 保存用户偏好设置
     * @param {Object} newPreferences - 新的偏好设置
     */
    savePreferences(newPreferences) {
      this.preferences = {
        ...this.preferences,
        ...newPreferences
      }
      
      storage.set(STORAGE_KEYS.USER_PREFERENCES, this.preferences)
    },

    /**
     * 检查用户名是否可用
     * @param {string} username - 用户名
     */
    async checkUsernameAvailable(username) {
      try {
        return await userApi.checkUsernameAvailable(username)
      } catch (error) {
        console.error('检查用户名可用性失败:', error)
        return false
      }
    },

    /**
     * 获取记住的用户名
     */
    getRememberedUsername() {
      if (this.preferences.rememberUsername) {
        return storage.get(STORAGE_KEYS.REMEMBERED_USERNAME)
      }
      return null
    },

    /**
     * 同步离线数据
     */
    async syncOfflineData() {
      if (!networkManager.checkConnection() || !this.currentUser) {
        return
      }
      
      try {
        // 如果是临时用户，先同步用户注册
        if (this.currentUser.isTemporary) {
          await this.syncTemporaryUser()
        }
        
        // 同步离线游戏记录
        await this.syncOfflineRecords()
        
        // 重新加载用户统计
        await this.loadUserStats()
        
        ElMessage.success('数据同步完成')
      } catch (error) {
        console.error('数据同步失败:', error)
        ElMessage.error('数据同步失败，请稍后重试')
      }
    },

    /**
     * 同步临时用户
     */
    async syncTemporaryUser() {
      if (!this.currentUser.isTemporary) return
      
      try {
        const userData = {
          username: this.currentUser.username,
          displayName: this.currentUser.displayName
        }
        
        const result = await userApi.registerUser(userData)
        const syncedUser = result.data
        
        // 更新当前用户信息
        this.currentUser = {
          ...syncedUser,
          isTemporary: false
        }
        
        // 更新本地存储
        storage.set(STORAGE_KEYS.CURRENT_USER, {
          ...this.currentUser,
          isAnonymous: this.isAnonymous,
          lastLoginTime: Date.now()
        })
        
        console.log('临时用户同步成功')
      } catch (error) {
        console.error('临时用户同步失败:', error)
        throw error
      }
    },

    /**
     * 同步离线记录
     */
    async syncOfflineRecords() {
      const offlineRecords = storage.get(STORAGE_KEYS.OFFLINE_RECORDS) || []
      const unsynced = offlineRecords.filter(record => !record.synced)
      
      for (const record of unsynced) {
        try {
          // 更新记录中的用户ID
          if (record.userId && record.userId.startsWith('temp_')) {
            record.userId = this.currentUser.id
          }
          
          networkManager.addToSyncQueue({
            type: 'GAME_RECORD',
            data: record
          })
        } catch (error) {
          console.error('添加同步记录失败:', error)
        }
      }
      
      if (unsynced.length > 0) {
        await networkManager.startSync()
      }
    },

    /**
     * 用户登出
     */
    logout() {
      this.currentUser = null
      this.isLoggedIn = false
      this.isAnonymous = false
      this.userStats = {
        totalGames: 0,
        bestScore: null,
        avgAttempts: 0,
        currentRank: null,
        totalPlayTime: 0,
        completionRate: 0
      }
      
      // 清理本地存储（保留偏好设置）
      storage.remove(STORAGE_KEYS.CURRENT_USER)
      storage.remove(STORAGE_KEYS.USER_STATS)
      storage.remove(STORAGE_KEYS.GAME_SESSION)
      
      if (!this.preferences.rememberUsername) {
        storage.remove(STORAGE_KEYS.REMEMBERED_USERNAME)
      }
    },

    /**
     * 清理所有数据
     */
    clearAllData() {
      this.logout()
      storage.clear()
      this.preferences = {
        rememberUsername: true,
        showRankingNotifications: true,
        enableSoundEffects: true,
        theme: 'light'
      }
    }
  }
})