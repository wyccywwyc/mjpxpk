<template>
  <div class="quick-stats">
    <el-card class="stats-card" shadow="hover">
      <template #header>
        <div class="stats-header">
          <h3>快速统计</h3>
          <el-button 
            type="text" 
            size="small" 
            @click="goToRanking"
            icon="More"
          >
            查看更多
          </el-button>
        </div>
      </template>

      <div v-if="loading" class="loading-container">
        <el-skeleton :rows="3" animated />
      </div>

      <div v-else-if="hasUser" class="stats-content">
        <div class="user-summary">
          <div class="user-info">
            <el-avatar :size="40" :src="userAvatar">
              <el-icon><User /></el-icon>
            </el-avatar>
            <div class="user-details">
              <div class="username">{{ currentUser.displayName || currentUser.username }}</div>
              <div class="user-rank">排名: #{{ userStats.currentRank || '-' }}</div>
            </div>
          </div>
          <el-button 
            type="primary" 
            size="small" 
            @click="goToProfile"
            icon="User"
          >
            个人中心
          </el-button>
        </div>

        <el-divider />

        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-value">{{ userStats.bestScore || '-' }}</div>
            <div class="stat-label">最佳成绩</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ formatAvgAttempts(userStats.avgAttempts) }}</div>
            <div class="stat-label">平均尝试</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ userStats.totalGames || 0 }}</div>
            <div class="stat-label">总游戏数</div>
          </div>
        </div>

        <div class="top-players">
          <div class="top-header">
            <h4>排行榜前三</h4>
            <el-button 
              type="text" 
              size="small" 
              @click="goToRanking"
              icon="Trophy"
            >
              完整榜单
            </el-button>
          </div>
          <div class="top-list">
            <div 
              v-for="(player, index) in topPlayers" 
              :key="player.userId"
              class="top-player"
              :class="{ 'current-user': player.userId === currentUser?.id }"
              @click="viewPlayerProfile(player)"
            >
              <div class="rank-badge" :class="`rank-${index + 1}`">
                {{ index + 1 }}
              </div>
              <div class="player-info">
                <div class="player-name">{{ player.displayName || player.username }}</div>
                <div class="player-score">{{ player.bestScore }}次</div>
              </div>
              <el-tag v-if="player.userId === currentUser?.id" type="success" size="small">
                我
              </el-tag>
            </div>
          </div>
          
          <!-- 排名变化趋势 -->
          <div v-if="hasUser && userStats.rankChange" class="rank-trend">
            <el-divider />
            <div class="trend-info">
              <span class="trend-label">排名变化:</span>
              <div class="trend-value" :class="getTrendClass(userStats.rankChange)">
                <el-icon v-if="userStats.rankChange > 0">
                  <ArrowUp />
                </el-icon>
                <el-icon v-else-if="userStats.rankChange < 0">
                  <ArrowDown />
                </el-icon>
                <el-icon v-else>
                  <Minus />
                </el-icon>
                <span>
                  {{ userStats.rankChange > 0 ? '上升' : userStats.rankChange < 0 ? '下降' : '持平' }}
                  {{ userStats.rankChange !== 0 ? Math.abs(userStats.rankChange) + '位' : '' }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="no-user-content">
        <el-icon size="48" color="#d9d9d9">
          <User />
        </el-icon>
        <p>注册后查看您的游戏统计</p>
        <el-button type="primary" size="small" @click="showRegistration">
          立即注册
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, More, Trophy, ArrowUp, ArrowDown, Minus } from '@element-plus/icons-vue'
import { rankingApi } from '../api/ranking'
import { useGameStore } from '../stores/game'

const router = useRouter()
const gameStore = useGameStore()

// 响应式数据
const loading = ref(false)
const userStats = ref({})
const topPlayers = ref([])

// 计算属性
const currentUser = computed(() => gameStore.currentUser)
const hasUser = computed(() => !!currentUser.value?.id)
const userAvatar = computed(() => currentUser.value?.avatarUrl || '')

// 方法
const loadQuickStats = async () => {
  try {
    loading.value = true
    
    // 加载排行榜前三
    const rankingResponse = await rankingApi.getLeaderboard(1, 3)
    if (rankingResponse.data?.records) {
      topPlayers.value = rankingResponse.data.records
    }
    
    // 如果有用户，加载用户统计
    if (currentUser.value?.id) {
      const userResponse = await rankingApi.getUserRanking(currentUser.value.id)
      if (userResponse.data) {
        userStats.value = userResponse.data
      }
    }
  } catch (error) {
    console.error('加载快速统计失败:', error)
    // 使用模拟数据
    topPlayers.value = createMockTopPlayers()
    if (currentUser.value?.id) {
      userStats.value = createMockUserStats()
    }
  } finally {
    loading.value = false
  }
}

const goToRanking = () => {
  router.push('/ranking')
}

const goToProfile = () => {
  router.push('/profile')
}

const showRegistration = () => {
  // 触发注册对话框
  ElMessage.info('请在游戏中进行注册')
}

const formatAvgAttempts = (avgAttempts) => {
  if (!avgAttempts) return '-'
  return Number(avgAttempts).toFixed(1)
}

const createMockTopPlayers = () => {
  return [
    {
      userId: 1,
      username: '麻将高手',
      displayName: '麻将高手',
      bestScore: 8,
      rank: 1
    },
    {
      userId: 2,
      username: '排序达人',
      displayName: '排序达人',
      bestScore: 10,
      rank: 2
    },
    {
      userId: 3,
      username: '挑战者',
      displayName: '挑战者',
      bestScore: 12,
      rank: 3
    }
  ]
}

const createMockUserStats = () => {
  return {
    currentRank: 15,
    bestScore: 18,
    avgAttempts: 22.5,
    totalGames: 12,
    rankChange: 3
  }
}

const viewPlayerProfile = (player) => {
  if (player.userId === currentUser.value?.id) {
    goToProfile()
  } else {
    ElMessage.info(`查看 ${player.displayName || player.username} 的详细信息`)
  }
}

const getTrendClass = (change) => {
  if (change > 0) return 'trend-up'
  if (change < 0) return 'trend-down'
  return 'trend-neutral'
}

// 生命周期
onMounted(() => {
  loadQuickStats()
})

// 暴露刷新方法
defineExpose({
  refresh: loadQuickStats
})
</script>

<style scoped>
.quick-stats {
  margin-bottom: 30px;
}

.stats-card {
  max-width: 400px;
  margin: 0 auto;
}

.stats-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stats-header h3 {
  margin: 0;
  color: #303133;
  font-size: 1.1rem;
}

.loading-container {
  padding: 20px;
}

.stats-content {
  padding: 10px 0;
}

.user-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.username {
  font-weight: 600;
  color: #303133;
  font-size: 0.95rem;
}

.user-rank {
  color: #909399;
  font-size: 0.85rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  margin-bottom: 20px;
}

.stat-item {
  text-align: center;
  padding: 10px;
  background: #f8f9fa;
  border-radius: 6px;
}

.stat-value {
  font-size: 1.3rem;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}

.stat-label {
  color: #909399;
  font-size: 0.8rem;
}

.top-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.top-players h4 {
  margin: 0;
  color: #303133;
  font-size: 0.95rem;
}

.top-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.top-player {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  background: #f8f9fa;
  border-radius: 6px;
  transition: all 0.2s ease;
  cursor: pointer;
}

.top-player:hover {
  background: #e9ecef;
}

.top-player.current-user {
  background: #e6f7ff;
  border: 1px solid #91d5ff;
}

.rank-badge {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8rem;
  font-weight: 600;
  color: white;
}

.rank-badge.rank-1 {
  background: #ffd700;
}

.rank-badge.rank-2 {
  background: #c0c0c0;
}

.rank-badge.rank-3 {
  background: #cd7f32;
}

.player-info {
  flex: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.player-name {
  font-weight: 500;
  color: #303133;
  font-size: 0.9rem;
}

.player-score {
  color: #67c23a;
  font-weight: 600;
  font-size: 0.85rem;
}

.no-user-content {
  text-align: center;
  padding: 30px 20px;
  color: #909399;
}

.no-user-content p {
  margin: 15px 0 20px 0;
  font-size: 0.9rem;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .stats-card {
    max-width: 100%;
  }
  
  .user-summary {
    flex-direction: column;
    gap: 15px;
    align-items: stretch;
  }
  
  .stats-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
  }
  
  .stat-value {
    font-size: 1.1rem;
  }
  
  .top-player {
    padding: 6px;
  }
}

@media (max-width: 480px) {
  .stats-grid {
    grid-template-columns: 1fr;
    gap: 8px;
  }
  
  .stat-item {
    padding: 8px;
  }
  
  .no-user-content {
    padding: 20px 15px;
  }
}

/* 排名趋势样式 */
.rank-trend {
  margin-top: 10px;
}

.trend-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
}

.trend-label {
  color: #909399;
  font-size: 0.85rem;
}

.trend-value {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.85rem;
  font-weight: 500;
}

.trend-value.trend-up {
  color: #67c23a;
}

.trend-value.trend-down {
  color: #f56c6c;
}

.trend-value.trend-neutral {
  color: #909399;
}
</style>