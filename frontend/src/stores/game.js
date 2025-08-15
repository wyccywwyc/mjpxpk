import { defineStore } from 'pinia'
import { gameApi } from '../api/game'
import { storage, STORAGE_KEYS } from '../utils/storage'
import { networkManager } from '../utils/network'
import { useUserStore } from './user'
import { useRankingStore } from './ranking'

export const useGameStore = defineStore('game', {
  state: () => ({
    // 游戏房间信息
    currentRoom: null,
    
    // 游戏状态
    playerACards: [],
    playerBCards: [],
    attempts: 0,
    isLocked: false,
    isChallenger: false,
    gameResult: null,
    
    // 会话管理
    sessionId: null,
    gameStartTime: null,
    gameDuration: 0,
    
    // 游戏设置
    gameSettings: {
      enableHints: true,
      enableTimer: true,
      enableSounds: true
    },
    
    // 加载状态
    loading: {
      initializing: false,
      submitting: false,
      saving: false
    }
  }),

  getters: {
    // 获取当前用户信息
    currentUser: () => {
      const userStore = useUserStore()
      return userStore.currentUser
    },
    
    // 检查是否有活跃会话
    hasActiveSession: (state) => {
      return !!state.sessionId && !!state.gameStartTime
    },
    
    // 计算游戏进度
    gameProgress: (state) => {
      if (!state.playerACards.length) return 0
      const correctCount = state.calculateCorrectCount()
      return Math.round((correctCount / state.playerACards.length) * 100)
    },
    
    // 检查是否可以提交
    canSubmit: (state) => {
      return !state.loading.submitting && state.hasActiveSession
    }
  },

  actions: {
    /**
     * 初始化游戏
     * @param {Object} options - 初始化选项
     */
    async initGame(options = {}) {
      this.loading.initializing = true
      
      try {
        const userStore = useUserStore()
        
        // 确保用户已登录
        if (!userStore.currentUser) {
          await userStore.restoreUserFromStorage()
        }
        
        // 先尝试从API获取数据
        const response = await gameApi.getShuffledCards()
        this.playerACards = [...response.data]
        this.playerBCards = [...response.data].sort(() => Math.random() - 0.5)
        
        // 重置游戏状态
        this.resetGameState()
        
        // 如果有用户，开始游戏会话
        if (userStore.currentUser) {
          await this.startGameSession()
        }
        
      } catch (error) {
        console.warn('API调用失败，使用本地数据:', error.message)
        
        // 降级方案：使用本地硬编码数据
        const localCards = [
          { id: 0, number: 1, suit: '万', suitClass: 'suit-wan' },
          { id: 1, number: 2, suit: '万', suitClass: 'suit-wan' },
          { id: 2, number: 3, suit: '万', suitClass: 'suit-wan' },
          { id: 3, number: 1, suit: '筒', suitClass: 'suit-tong' },
          { id: 4, number: 2, suit: '筒', suitClass: 'suit-tong' },
          { id: 5, number: 3, suit: '筒', suitClass: 'suit-tong' },
          { id: 6, number: 1, suit: '条', suitClass: 'suit-tiao' },
          { id: 7, number: 2, suit: '条', suitClass: 'suit-tiao' },
          { id: 8, number: 3, suit: '条', suitClass: 'suit-tiao' },
          { id: 9, number: 4, suit: '万', suitClass: 'suit-wan' }
        ]
        
        this.playerACards = [...localCards]
        this.playerBCards = [...localCards].sort(() => Math.random() - 0.5)
        this.resetGameState()
        
        // 离线模式也尝试开始会话
        const userStore = useUserStore()
        if (userStore.currentUser) {
          this.startOfflineSession()
        }
      } finally {
        this.loading.initializing = false
      }
    },

    /**
     * 重置游戏状态
     */
    resetGameState() {
      this.attempts = 0
      this.isLocked = false
      this.isChallenger = false
      this.gameResult = null
      this.gameDuration = 0
    },

    /**
     * 开始游戏会话
     */
    async startGameSession() {
      const userStore = useUserStore()
      if (!userStore.currentUser) return
      
      try {
        const sessionData = {
          userId: userStore.currentUser.id,
          gameType: 'mahjong_sorting',
          targetSequence: this.playerACards
        }
        
        if (networkManager.checkConnection()) {
          const result = await gameApi.startGame(sessionData)
          this.sessionId = result.data.sessionId
        } else {
          this.startOfflineSession()
        }
        
        this.gameStartTime = Date.now()
        
        // 保存会话信息
        storage.set(STORAGE_KEYS.GAME_SESSION, {
          sessionId: this.sessionId,
          startTime: this.gameStartTime,
          userId: userStore.currentUser.id
        })
        
      } catch (error) {
        console.error('开始游戏会话失败:', error)
        this.startOfflineSession()
      }
    },

    /**
     * 开始离线会话
     */
    startOfflineSession() {
      this.sessionId = 'offline_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
      this.gameStartTime = Date.now()
    },

    // 创建游戏房间
    async createRoom(playerAName = 'A玩家') {
      try {
        const response = await gameApi.createGame({
          playerAName,
          targetSequence: this.playerACards
        })
        this.currentRoom = response.data
        return response.data
      } catch (error) {
        throw new Error('创建游戏失败: ' + error.message)
      }
    },

    // 加入游戏房间
    async joinRoom(roomCode) {
      try {
        const response = await gameApi.getGameByRoomCode(roomCode)
        this.currentRoom = response.data
        this.playerACards = response.data.targetSequence
        this.playerBCards = [...response.data.targetSequence].sort(() => Math.random() - 0.5)
        this.isChallenger = true
        this.attempts = 0
        return response.data
      } catch (error) {
        throw new Error('加入游戏失败: ' + error.message)
      }
    },

    // 锁定牌序
    async lockCards() {
      if (!this.currentRoom) return
      try {
        await gameApi.lockRoom(this.currentRoom.id)
        this.isLocked = true
      } catch (error) {
        throw new Error('锁定牌序失败: ' + error.message)
      }
    },

    // 解锁牌序
    async unlockCards() {
      if (!this.currentRoom) return
      try {
        await gameApi.unlockRoom(this.currentRoom.id)
        this.isLocked = false
      } catch (error) {
        throw new Error('解锁牌序失败: ' + error.message)
      }
    },

    /**
     * 检查排序
     * @param {string} playerBName - B玩家名称
     */
    async checkOrder(playerBName = 'B玩家') {
      if (!this.hasActiveSession) {
        throw new Error('没有活跃的游戏会话')
      }
      
      this.loading.submitting = true
      
      try {
        const userStore = useUserStore()
        const rankingStore = useRankingStore()
        
        const requestData = {
          sessionId: this.sessionId,
          currentSequence: this.playerBCards,
          attemptNumber: this.attempts + 1
        }
        
        // 如果有房间信息，添加房间相关数据
        if (this.currentRoom) {
          requestData.roomId = this.currentRoom.id
          requestData.playerBName = playerBName
        }
        
        // 添加用户信息，这是关键！
        if (userStore.currentUser) {
          requestData.username = userStore.currentUser.username
          requestData.displayName = userStore.currentUser.displayName || userStore.currentUser.username
          requestData.isAnonymous = userStore.currentUser.isAnonymous || false
        }
        
        let response
        
        if (networkManager.checkConnection()) {
          // 在线模式：调用API记录尝试
          response = await gameApi.recordAttempt(requestData)
          this.attempts = response.data.attemptCount
          this.gameResult = response.data
        } else {
          // 离线模式：本地处理
          this.attempts++
          const correctCount = this.calculateCorrectCount()
          const isCompleted = correctCount === this.playerACards.length
          
          const offlineResult = {
            attemptCount: this.attempts,
            correctCount,
            isCompleted,
            currentSequence: [...this.playerBCards],
            timestamp: Date.now()
          }
          
          this.gameResult = offlineResult
          
          // 保存离线记录
          this.saveOfflineRecord({
            ...requestData,
            result: offlineResult
          })
          
          response = { data: offlineResult }
        }
        
        // 如果游戏完成，处理完成逻辑
        if (this.gameResult.isCompleted) {
          await this.handleGameCompletion()
        }
        
        return response.data
      } catch (error) {
        console.error('检查排序失败:', error)
        throw error
      } finally {
        this.loading.submitting = false
      }
    },

    /**
     * 处理游戏完成
     */
    async handleGameCompletion() {
      const userStore = useUserStore()
      const rankingStore = useRankingStore()
      
      if (!userStore.currentUser || !this.gameResult) return
      
      try {
        this.gameDuration = Date.now() - this.gameStartTime
        
        const completionData = {
          sessionId: this.sessionId,
          totalAttempts: this.gameResult.attemptCount,
          isCompleted: true,
          duration: this.gameDuration,
          finalSequence: [...this.playerBCards],
          // 添加用户信息，这是关键！
          username: userStore.currentUser.username,
          displayName: userStore.currentUser.displayName || userStore.currentUser.username,
          isAnonymous: userStore.isAnonymous
        }
        
        // 游戏完成的记录已经在 recordAttempt 中处理了，这里不需要再次调用 completeGame
        console.log('游戏完成，记录已在 recordAttempt 中保存:', completionData)
        
        // 更新用户统计
        userStore.updateLocalStats(this.gameResult)
        
        // 更新排名数据
        rankingStore.updateLocalRanking(this.gameResult, userStore.currentUser.id)
        
        // 清理会话
        this.endGameSession()
        
      } catch (error) {
        console.error('处理游戏完成失败:', error)
      }
    },

    /**
     * 结束游戏会话
     */
    endGameSession() {
      this.sessionId = null
      this.gameStartTime = null
      storage.remove(STORAGE_KEYS.GAME_SESSION)
    },

    // 交换牌的位置
    swapCards(index1, index2) {
      if (this.isChallenger) {
        [this.playerBCards[index1], this.playerBCards[index2]] = 
        [this.playerBCards[index2], this.playerBCards[index1]]
      } else if (!this.isLocked) {
        [this.playerACards[index1], this.playerACards[index2]] = 
        [this.playerACards[index2], this.playerACards[index1]]
      }
    },

    /**
     * 恢复游戏会话
     */
    restoreGameSession() {
      const session = storage.get(STORAGE_KEYS.GAME_SESSION)
      const userStore = useUserStore()
      
      if (session && userStore.currentUser && session.userId === userStore.currentUser.id) {
        this.sessionId = session.sessionId
        this.gameStartTime = session.startTime
        return true
      }
      
      return false
    },

    /**
     * 保存离线游戏记录
     * @param {Object} recordData - 记录数据
     */
    saveOfflineRecord(recordData) {
      const userStore = useUserStore()
      const offlineRecords = storage.get(STORAGE_KEYS.OFFLINE_RECORDS) || []
      
      offlineRecords.push({
        ...recordData,
        userId: userStore.currentUser?.id,
        timestamp: Date.now(),
        synced: false
      })
      
      storage.set(STORAGE_KEYS.OFFLINE_RECORDS, offlineRecords)
    },

    /**
     * 同步离线记录
     */
    async syncOfflineRecords() {
      const userStore = useUserStore()
      
      if (!networkManager.checkConnection() || !userStore.currentUser) {
        return
      }

      const offlineRecords = storage.get(STORAGE_KEYS.OFFLINE_RECORDS) || []
      const unsynced = offlineRecords.filter(record => !record.synced)
      
      for (const record of unsynced) {
        // 更新用户ID（如果是临时用户转为正式用户）
        if (record.userId && record.userId.startsWith('temp_')) {
          record.userId = userStore.currentUser.id
        }
        
        networkManager.addToSyncQueue({
          type: 'GAME_RECORD',
          url: '/game/record-attempt',
          data: record
        })
      }
      
      if (unsynced.length > 0) {
        await networkManager.startSync()
      }
    },

    // 本地计算正确位置数量
    calculateCorrectCount() {
      if (!this.playerACards || !this.playerBCards) {
        return 0
      }
      
      let correctCount = 0
      const minLength = Math.min(this.playerACards.length, this.playerBCards.length)
      
      for (let i = 0; i < minLength; i++) {
        if (this.playerACards[i]?.id === this.playerBCards[i]?.id) {
          correctCount++
        }
      }
      
      return correctCount
    },

    /**
     * 本地计算正确位置数量
     */
    calculateCorrectCount() {
      if (!this.playerACards || !this.playerBCards) {
        return 0
      }
      
      let correctCount = 0
      const minLength = Math.min(this.playerACards.length, this.playerBCards.length)
      
      console.log('计算正确位置数量:')
      console.log('playerACards:', this.playerACards)
      console.log('playerBCards:', this.playerBCards)
      
      for (let i = 0; i < minLength; i++) {
        const cardA = this.playerACards[i]
        const cardB = this.playerBCards[i]
        const isMatch = cardA?.id === cardB?.id
        
        console.log(`位置 ${i}: A卡牌 ${cardA?.id} vs B卡牌 ${cardB?.id} = ${isMatch}`)
        
        if (isMatch) {
          correctCount++
        }
      }
      
      console.log('总正确数量:', correctCount)
      return correctCount
    },

    /**
     * 暂停游戏
     */
    async pauseGame() {
      if (!this.hasActiveSession) return
      
      try {
        if (networkManager.checkConnection()) {
          await gameApi.pauseGame(this.sessionId)
        }
        
        // 记录暂停时间
        this.gameDuration += Date.now() - this.gameStartTime
        this.gameStartTime = null
        
      } catch (error) {
        console.error('暂停游戏失败:', error)
      }
    },

    /**
     * 恢复游戏
     */
    async resumeGame() {
      if (!this.sessionId) return
      
      try {
        if (networkManager.checkConnection()) {
          await gameApi.resumeGame(this.sessionId)
        }
        
        // 重新开始计时
        this.gameStartTime = Date.now()
        
      } catch (error) {
        console.error('恢复游戏失败:', error)
      }
    },

    /**
     * 放弃游戏
     */
    async abandonGame() {
      if (!this.hasActiveSession) return
      
      try {
        if (networkManager.checkConnection()) {
          await gameApi.abandonGame(this.sessionId)
        }
        
        // 结束会话
        this.endGameSession()
        this.resetGameState()
        
      } catch (error) {
        console.error('放弃游戏失败:', error)
      }
    },

    /**
     * 重置游戏
     */
    resetGame() {
      this.currentRoom = null
      this.playerACards = []
      this.playerBCards = []
      this.resetGameState()
      this.endGameSession()
    }
  }
})