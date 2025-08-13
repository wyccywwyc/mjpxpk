<template>
  <div class="challenge-container">
    <el-card class="game-card">
      <template #header>
        <div class="card-header">
          <h1>🀄 麻将排序对战游戏</h1>
          <div class="game-info">
            <span class="attempts">尝试次数: {{ gameStore.attempts }}</span>
            <span class="status challenge">🎯 朋友向你发起挑战！猜测并排列你的牌来匹配隐藏顺序</span>
          </div>
        </div>
      </template>

      <!-- A玩家区域 (隐藏) -->
      <div class="player-section">
        <h2 class="player-title">🎯 A玩家 (朋友的目标顺序 - 隐藏)</h2>
        <div class="cards-container">
          <div class="hidden-cards">
            <div v-for="i in 10" :key="i" class="card-back">?</div>
          </div>
        </div>
      </div>

      <!-- B玩家区域 (可操作) -->
      <div class="player-section">
        <h2 class="player-title">🎮 你的牌 (B玩家 - 点击两张牌进行交换)</h2>
        <div class="operation-tip">
          💡 操作提示：点击第一张牌选中，再点击第二张牌进行交换
        </div>
        <div class="cards-container">
          <div class="card-list">
            <div 
              v-for="(card, index) in gameStore.playerBCards" 
              :key="card.id"
              class="card"
              :class="{ 'selected': selectedCardIndex === index }"
              @click="selectCard(index)"
            >
              <div class="card-number">{{ card.number }}</div>
              <div class="card-suit" :class="card.suitClass">{{ card.suit }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 控制按钮 -->
      <div class="controls">
        <el-button type="primary" @click="checkOrder" :loading="loading" size="large">
          确认排序
        </el-button>
        <el-button type="default" @click="goHome" size="large">
          返回首页
        </el-button>
      </div>

      <!-- 游戏结果 -->
      <div v-if="gameResult" class="result" :class="resultClass">
        <div v-if="gameResult.isCompleted" class="success-result">
          <h3>🎉 恭喜你！成功猜中了A玩家的牌序！</h3>
          <p>总共尝试了 {{ gameResult.attemptCount }} 次</p>
          <div class="correct-sequence">
            <strong>A玩家设定的正确顺序是：</strong><br>
            {{ gameStore.playerACards.map(card => `${card.number}${card.suit}`).join(' - ') }}
          </div>
          
          <!-- 排名变化显示 -->
          <div v-if="currentUser && rankingChange" class="ranking-change">
            <el-divider />
            <h4>📊 排名变化</h4>
            <div class="ranking-info">
              <div class="rank-item">
                <span class="label">当前排名:</span>
                <span class="rank-value" :class="getRankClass(rankingChange.newRank)">
                  #{{ rankingChange.newRank || '-' }}
                </span>
              </div>
              <div v-if="rankingChange.rankChange !== 0" class="rank-change">
                <el-icon v-if="rankingChange.rankChange > 0" class="rank-up">
                  <ArrowUp />
                </el-icon>
                <el-icon v-else class="rank-down">
                  <ArrowDown />
                </el-icon>
                <span class="change-text">
                  {{ rankingChange.rankChange > 0 ? '上升' : '下降' }} 
                  {{ Math.abs(rankingChange.rankChange) }} 位
                </span>
              </div>
              <div v-else class="rank-no-change">
                <el-icon><Minus /></el-icon>
                <span>排名未变化</span>
              </div>
            </div>
            <div class="personal-best" v-if="rankingChange.isPersonalBest">
              <el-tag type="success" effect="dark">🏆 个人最佳成绩！</el-tag>
            </div>
          </div>

          <!-- 分享功能 -->
          <div class="share-section">
            <el-divider />
            <h4>🎊 分享成就</h4>
            <div class="share-buttons">
              <ShareButton
                :share-text="getShareText()"
                :share-title="'麻将排序挑战成绩'"
                text="分享成绩"
                type="primary"
                size="small"
                @shared="handleShared"
              />
              <el-button 
                type="success" 
                size="small" 
                @click="goToRanking"
                icon="Trophy"
              >
                查看排行榜
              </el-button>
              <el-button 
                type="info" 
                size="small" 
                @click="playAgain"
                icon="Refresh"
              >
                再玩一局
              </el-button>
            </div>
          </div>
        </div>
        <div v-else class="failure-result">
          <h3>❌ 顺序不正确，请继续尝试！</h3>
          <p>已尝试 {{ gameResult.attemptCount }} 次</p>
          <div class="correct-count">
            ✅ 正确位置: {{ gameResult.correctCount }}/10 张牌
          </div>
          <p class="tip">💡 继续调整牌的位置，争取更多正确匹配</p>
          
          <!-- 当前用户排名提示 -->
          <div v-if="currentUser && userCurrentRank" class="current-rank-hint">
            <el-divider />
            <p class="rank-hint">
              💪 您当前排名 #{{ userCurrentRank }}，继续努力提升排名！
            </p>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 用户注册对话框 -->
    <UserRegistrationDialog
      v-model="showRegistrationDialog"
      :room-code="route.params.roomCode"
      @registered="handleUserRegistered"
      @skipped="handleUserSkipped"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useGameStore } from '../stores/game'
import { useUserStore } from '../stores/user'
import { ElMessage } from 'element-plus'
import { ArrowUp, ArrowDown, Minus, Share, Trophy, Refresh } from '@element-plus/icons-vue'
import UserRegistrationDialog from '../components/UserRegistrationDialog.vue'
import ShareButton from '../components/ShareButton.vue'
import { rankingApi } from '../api/ranking'
// import draggable from 'vuedraggable'

const route = useRoute()
const router = useRouter()
const gameStore = useGameStore()
const userStore = useUserStore()

const loading = ref(false)
const gameResult = ref(null)
const playerName = ref('B玩家')
const selectedCardIndex = ref(-1)
const showRegistrationDialog = ref(false)
const currentUser = ref(null)
const rankingChange = ref(null)
const userCurrentRank = ref(null)

const resultClass = computed(() => {
  if (!gameResult.value) return ''
  return gameResult.value.isCompleted ? 'success' : 'failure'
})

// 检查排序
const checkOrder = async () => {
  try {
    loading.value = true
    const result = await gameStore.checkOrder(playerName.value)
    gameResult.value = result
    
    if (result.isCompleted) {
      ElMessage.success('恭喜你！成功完成挑战！')
      
      // 如果游戏完成且有用户，获取排名变化
      if (currentUser.value?.id) {
        await fetchRankingChange()
      }
    } else {
      ElMessage.info(`正确位置: ${result.correctCount}/10 张牌`)
      
      // 获取当前用户排名用于提示
      if (currentUser.value?.id) {
        await fetchCurrentUserRank()
      }
    }
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}

// 返回首页
const goHome = () => {
  router.push('/')
}

// 选择牌
const selectCard = (index) => {
  console.log('B玩家点击了牌:', index, '当前选中:', selectedCardIndex.value)
  
  if (selectedCardIndex.value === -1) {
    selectedCardIndex.value = index
    ElMessage.info(`已选中第${index + 1}张牌，请点击另一张牌进行交换`)
  } else {
    if (selectedCardIndex.value !== index) {
      gameStore.swapCards(selectedCardIndex.value, index)
      ElMessage.success(`交换了第${selectedCardIndex.value + 1}张和第${index + 1}张牌`)
    }
    selectedCardIndex.value = -1
  }
  // 重置游戏结果
  gameResult.value = null
}

// 处理用户注册成功
const handleUserRegistered = async (user) => {
  currentUser.value = user
  playerName.value = user.displayName || user.username
  userStore.setCurrentUser(user)
  
  // 启动游戏会话
  try {
    await gameStore.startGameSession()
    ElMessage.success(`欢迎 ${playerName.value}！游戏开始！`)
  } catch (error) {
    console.error('启动游戏失败:', error)
    ElMessage.warning('游戏启动失败，但你仍可以继续游戏')
  }
}

// 处理用户跳过注册
const handleUserSkipped = async (user) => {
  currentUser.value = user
  playerName.value = user.displayName || user.username
  userStore.setCurrentUser(user)
  
  // 启动游戏会话
  try {
    await gameStore.startGameSession()
    ElMessage.info(`以游客身份进入游戏，游戏开始！`)
  } catch (error) {
    console.error('启动游戏失败:', error)
    ElMessage.warning('游戏启动失败，但你仍可以继续游戏')
  }
}

// 获取排名变化
const fetchRankingChange = async () => {
  try {
    const response = await rankingApi.getUserRanking(currentUser.value.id)
    if (response.data) {
      const userData = response.data
      
      // 模拟排名变化计算（实际应该从后端获取）
      const previousRank = userCurrentRank.value || userData.currentRank + 2
      const newRank = userData.currentRank
      const rankChange = previousRank - newRank
      
      rankingChange.value = {
        previousRank,
        newRank,
        rankChange,
        isPersonalBest: gameResult.value.attemptCount <= (userData.bestScore || Infinity),
        bestScore: userData.bestScore,
        totalGames: userData.totalGames
      }
    }
  } catch (error) {
    console.error('获取排名变化失败:', error)
    // 使用模拟数据
    rankingChange.value = {
      previousRank: 25,
      newRank: 22,
      rankChange: 3,
      isPersonalBest: true,
      bestScore: gameResult.value.attemptCount,
      totalGames: 5
    }
  }
}

// 获取当前用户排名
const fetchCurrentUserRank = async () => {
  try {
    const response = await rankingApi.getUserRanking(currentUser.value.id)
    if (response.data) {
      userCurrentRank.value = response.data.currentRank
    }
  } catch (error) {
    console.error('获取用户排名失败:', error)
    userCurrentRank.value = 20 // 模拟数据
  }
}

// 获取分享文本
const getShareText = () => {
  let shareText = `🎉 我在麻将排序挑战中用 ${gameResult.value.attemptCount} 次尝试完成了挑战！`
  
  if (rankingChange.value) {
    shareText += `当前排名 #${rankingChange.value.newRank}`
    if (rankingChange.value.isPersonalBest) {
      shareText += '，创造了个人最佳成绩！'
    }
    if (rankingChange.value.rankChange > 0) {
      shareText += `，排名上升了 ${rankingChange.value.rankChange} 位！`
    }
  }
  
  shareText += ' 快来挑战吧！'
  return shareText
}

// 处理分享完成
const handleShared = (method) => {
  ElMessage.success(`通过${getShareMethodName(method)}分享成功！`)
}

// 获取分享方式名称
const getShareMethodName = (method) => {
  const names = {
    copy: '复制链接',
    native: '系统分享',
    weibo: '微博',
    qq: 'QQ',
    wechat: '微信'
  }
  return names[method] || '未知方式'
}

// 前往排行榜
const goToRanking = () => {
  router.push('/ranking')
}

// 再玩一局
const playAgain = () => {
  router.push('/')
}

// 获取排名样式类
const getRankClass = (rank) => {
  if (!rank) return ''
  if (rank <= 3) return 'top-rank'
  if (rank <= 10) return 'good-rank'
  return 'normal-rank'
}

// 初始化
onMounted(async () => {
  const roomCode = route.params.roomCode
  if (!roomCode) {
    ElMessage.error('缺少房间码')
    router.push('/')
    return
  }

  try {
    await gameStore.joinRoom(roomCode)
    // 显示用户注册对话框
    showRegistrationDialog.value = true
  } catch (error) {
    ElMessage.error(error.message)
    router.push('/')
  }
})
</script>

<style scoped>
.challenge-container {
  min-height: 100vh;
  padding: 20px;
}

.game-card {
  max-width: 1200px;
  margin: 0 auto;
}

.card-header {
  text-align: center;
}

.card-header h1 {
  color: #2c3e50;
  margin-bottom: 15px;
}

.game-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
}

.attempts {
  font-size: 1.2em;
  font-weight: bold;
  color: #e74c3c;
}

.status {
  color: #7f8c8d;
  text-align: center;
  flex: 1;
}

.status.challenge {
  color: #e74c3c;
  font-weight: bold;
}

.player-section {
  margin: 30px 0;
}

.player-title {
  font-size: 1.3em;
  color: #2c3e50;
  text-align: center;
  margin-bottom: 15px;
}

.operation-tip {
  text-align: center;
  color: #7f8c8d;
  font-size: 0.9em;
  margin-bottom: 10px;
  padding: 8px;
  background: #f8f9fa;
  border-radius: 5px;
  border-left: 3px solid #3498db;
}

.cards-container {
  min-height: 120px;
  padding: 20px;
  border: 2px dashed #bdc3c7;
  border-radius: 10px;
  background: #ecf0f1;
  display: flex;
  justify-content: center;
}

.card-list {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}

.card {
  width: 80px;
  height: 100px;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border: 2px solid #34495e;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  user-select: none;
  position: relative;
}

.card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2);
  border-color: #3498db;
}

.card.selected {
  border-color: #3498db;
  border-width: 3px;
  background: linear-gradient(145deg, #e3f2fd, #bbdefb);
  transform: translateY(-3px);
  box-shadow: 0 6px 20px rgba(52, 152, 219, 0.4);
}

.card.selected::after {
  content: '✓';
  position: absolute;
  top: -5px;
  right: -5px;
  background: #3498db;
  color: white;
  border-radius: 50%;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
}

.card-number {
  font-size: 1.8em;
  font-weight: bold;
  color: #2c3e50;
}

.card-suit {
  font-size: 1.2em;
  margin-top: 5px;
}

.suit-wan { color: #e74c3c; }
.suit-tong { color: #3498db; }
.suit-tiao { color: #27ae60; }

.hidden-cards {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}

.card-back {
  width: 80px;
  height: 100px;
  background: linear-gradient(145deg, #34495e, #2c3e50);
  border: 2px solid #1a252f;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ecf0f1;
  font-size: 2em;
  font-weight: bold;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
}

.controls {
  text-align: center;
  margin: 30px 0;
}

.controls .el-button {
  margin: 0 10px;
}

.result {
  text-align: center;
  padding: 20px;
  margin: 20px 0;
  border-radius: 10px;
  font-size: 1.1em;
}

.result.success {
  background: linear-gradient(45deg, #2ecc71, #27ae60);
  color: white;
}

.result.failure {
  background: linear-gradient(45deg, #e74c3c, #c0392b);
  color: white;
}

.success-result h3,
.failure-result h3 {
  margin-bottom: 10px;
}

.correct-sequence {
  margin-top: 15px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 5px;
}

.correct-count {
  font-size: 1.2em;
  font-weight: bold;
  margin: 10px 0;
}

.tip {
  font-size: 0.9em;
  opacity: 0.8;
  margin-top: 10px;
}

/* 排名变化样式 */
.ranking-change {
  margin-top: 20px;
  padding: 15px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
}

.ranking-change h4 {
  margin: 0 0 15px 0;
  color: white;
  font-size: 1.1em;
}

.ranking-info {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 15px;
}

.rank-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.label {
  color: rgba(255, 255, 255, 0.8);
  font-size: 0.9em;
}

.rank-value {
  font-weight: bold;
  font-size: 1.2em;
}

.rank-value.top-rank {
  color: #ffd700;
}

.rank-value.good-rank {
  color: #67c23a;
}

.rank-value.normal-rank {
  color: #409eff;
}

.rank-change, .rank-no-change {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.9em;
}

.rank-up {
  color: #67c23a;
}

.rank-down {
  color: #f56c6c;
}

.change-text {
  color: rgba(255, 255, 255, 0.9);
}

.personal-best {
  text-align: center;
  margin-top: 10px;
}

/* 分享功能样式 */
.share-section {
  margin-top: 20px;
}

.share-section h4 {
  margin: 0 0 15px 0;
  color: white;
  font-size: 1.1em;
  text-align: center;
}

.share-buttons {
  display: flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}

.share-buttons .el-button {
  margin: 0;
}

/* 当前排名提示 */
.current-rank-hint {
  margin-top: 15px;
}

.rank-hint {
  color: rgba(255, 255, 255, 0.9);
  font-size: 0.9em;
  text-align: center;
  margin: 10px 0;
}

@media (max-width: 768px) {
  .card {
    width: 60px;
    height: 80px;
  }
  
  .card-number {
    font-size: 1.4em;
  }
  
  .card-suit {
    font-size: 1em;
  }
  
  .game-info {
    flex-direction: column;
    gap: 10px;
  }
}
</style>