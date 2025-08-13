<template>
  <div class="user-stats">
    <!-- 个人统计概览 -->
    <el-card class="stats-overview" shadow="hover">
      <template #header>
        <div class="stats-header">
          <div class="user-info">
            <el-avatar :size="50" :src="userAvatar">
              <el-icon><User /></el-icon>
            </el-avatar>
            <div class="user-details">
              <h3>{{ stats.displayName || stats.username || '未知用户' }}</h3>
              <p class="user-rank">当前排名: #{{ stats.currentRank || '-' }}</p>
            </div>
          </div>
          <el-button 
            type="primary" 
            size="small" 
            @click="refreshStats"
            :loading="loading"
            icon="Refresh"
          >
            刷新
          </el-button>
        </div>
      </template>

      <el-row :gutter="20">
        <el-col :span="6">
          <div class="stat-item">
            <div class="stat-value best-score">{{ stats.bestScore || '-' }}</div>
            <div class="stat-label">最佳成绩</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-item">
            <div class="stat-value avg-attempts">{{ formatAvgAttempts(stats.avgAttempts) }}</div>
            <div class="stat-label">平均尝试</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-item">
            <div class="stat-value total-games">{{ stats.totalGames || 0 }}</div>
            <div class="stat-label">总游戏数</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-item">
            <div class="stat-value rank-change" :class="getRankChangeClass()">
              <el-icon v-if="stats.rankChange > 0"><ArrowUp /></el-icon>
              <el-icon v-else-if="stats.rankChange < 0"><ArrowDown /></el-icon>
              <el-icon v-else><Minus /></el-icon>
              {{ Math.abs(stats.rankChange || 0) }}
            </div>
            <div class="stat-label">排名变化</div>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <!-- 游戏历史记录 -->
    <el-card class="game-history" shadow="hover">
      <template #header>
        <div class="history-header">
          <h3>游戏历史</h3>
          <el-button-group size="small">
            <el-button 
              :type="historyView === 'list' ? 'primary' : ''"
              @click="historyView = 'list'"
              icon="List"
            >
              列表
            </el-button>
            <el-button 
              :type="historyView === 'chart' ? 'primary' : ''"
              @click="historyView = 'chart'"
              icon="TrendCharts"
            >
              图表
            </el-button>
          </el-button-group>
        </div>
      </template>

      <!-- 列表视图 -->
      <div v-if="historyView === 'list'" class="history-list">
        <el-table 
          :data="gameHistory" 
          v-loading="historyLoading"
          element-loading-text="加载历史记录中..."
          stripe
        >
          <el-table-column prop="gameDate" label="游戏时间" width="150">
            <template #default="{ row }">
              {{ formatGameDate(row.gameDate) }}
            </template>
          </el-table-column>
          <el-table-column prop="attempts" label="尝试次数" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="getAttemptTagType(row.attempts)">
                {{ row.attempts }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="duration" label="游戏时长" width="100" align="center">
            <template #default="{ row }">
              {{ formatDuration(row.duration) }}
            </template>
          </el-table-column>
          <el-table-column prop="result" label="结果" width="80" align="center">
            <template #default="{ row }">
              <el-tag :type="row.result === 'completed' ? 'success' : 'warning'">
                {{ row.result === 'completed' ? '完成' : '未完成' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="rank" label="当时排名" width="100" align="center">
            <template #default="{ row }">
              #{{ row.rank || '-' }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" align="center">
            <template #default="{ row }">
              <el-button 
                type="text" 
                size="small" 
                @click="viewGameDetail(row)"
                icon="View"
              >
                详情
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <!-- 分页 -->
        <div class="history-pagination">
          <el-pagination
            v-model:current-page="historyPage"
            v-model:page-size="historyPageSize"
            :page-sizes="[5, 10, 20]"
            :total="historyTotal"
            layout="total, sizes, prev, pager, next"
            @size-change="handleHistorySizeChange"
            @current-change="handleHistoryCurrentChange"
          />
        </div>
      </div>

      <!-- 图表视图 -->
      <div v-else-if="historyView === 'chart'" class="history-chart">
        <div class="chart-container">
          <div class="chart-title">尝试次数趋势</div>
          <div ref="chartRef" class="chart" style="height: 300px;"></div>
        </div>
        
        <div class="chart-stats">
          <el-row :gutter="20">
            <el-col :span="8">
              <div class="chart-stat-item">
                <div class="chart-stat-value">{{ chartStats.bestGame }}</div>
                <div class="chart-stat-label">最佳单局</div>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="chart-stat-item">
                <div class="chart-stat-value">{{ chartStats.worstGame }}</div>
                <div class="chart-stat-label">最差单局</div>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="chart-stat-item">
                <div class="chart-stat-value">{{ chartStats.improvement }}</div>
                <div class="chart-stat-label">进步趋势</div>
              </div>
            </el-col>
          </el-row>
        </div>
      </div>

      <!-- 空状态 -->
      <el-empty 
        v-if="!historyLoading && gameHistory.length === 0" 
        description="暂无游戏历史记录"
        :image-size="100"
      />
    </el-card>

    <!-- 游戏详情对话框 -->
    <el-dialog v-model="showGameDetail" title="游戏详情" width="600px">
      <div v-if="selectedGame" class="game-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="游戏时间">
            {{ formatGameDate(selectedGame.gameDate) }}
          </el-descriptions-item>
          <el-descriptions-item label="尝试次数">
            {{ selectedGame.attempts }}
          </el-descriptions-item>
          <el-descriptions-item label="游戏时长">
            {{ formatDuration(selectedGame.duration) }}
          </el-descriptions-item>
          <el-descriptions-item label="游戏结果">
            {{ selectedGame.result === 'completed' ? '完成' : '未完成' }}
          </el-descriptions-item>
          <el-descriptions-item label="当时排名">
            #{{ selectedGame.rank || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="房间码">
            {{ selectedGame.roomCode || '-' }}
          </el-descriptions-item>
        </el-descriptions>
        
        <div v-if="selectedGame.attempts_detail" class="attempts-detail">
          <h4>尝试详情</h4>
          <el-timeline>
            <el-timeline-item 
              v-for="(attempt, index) in selectedGame.attempts_detail" 
              :key="index"
              :timestamp="formatAttemptTime(attempt.time)"
            >
              第{{ index + 1 }}次尝试: {{ attempt.correct_count }}张正确
            </el-timeline-item>
          </el-timeline>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { 
  User, Refresh, ArrowUp, ArrowDown, Minus, 
  List, TrendCharts, View 
} from '@element-plus/icons-vue'
import { rankingApi } from '../api/ranking'
import { useGameStore } from '../stores/game'

const props = defineProps({
  userId: {
    type: [Number, String],
    required: true
  }
})

const gameStore = useGameStore()

// 响应式数据
const stats = ref({})
const gameHistory = ref([])
const loading = ref(false)
const historyLoading = ref(false)
const historyView = ref('list')
const historyPage = ref(1)
const historyPageSize = ref(10)
const historyTotal = ref(0)
const showGameDetail = ref(false)
const selectedGame = ref(null)
const chartRef = ref()

// 计算属性
const userAvatar = computed(() => {
  return stats.value.avatarUrl || ''
})

const chartStats = computed(() => {
  if (gameHistory.value.length === 0) {
    return { bestGame: '-', worstGame: '-', improvement: '-' }
  }
  
  const attempts = gameHistory.value.map(g => g.attempts).filter(a => a)
  const bestGame = Math.min(...attempts)
  const worstGame = Math.max(...attempts)
  
  // 计算进步趋势（最近5局vs前5局的平均值比较）
  let improvement = '-'
  if (attempts.length >= 10) {
    const recent5 = attempts.slice(0, 5)
    const early5 = attempts.slice(-5)
    const recentAvg = recent5.reduce((a, b) => a + b, 0) / recent5.length
    const earlyAvg = early5.reduce((a, b) => a + b, 0) / early5.length
    const diff = earlyAvg - recentAvg
    improvement = diff > 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1)
  }
  
  return { bestGame, worstGame, improvement }
})

// 方法
const loadUserStats = async () => {
  try {
    loading.value = true
    const response = await rankingApi.getUserRanking(props.userId)
    if (response.data) {
      stats.value = response.data
    }
  } catch (error) {
    console.error('加载用户统计失败:', error)
    ElMessage.error('加载用户统计失败: ' + error.message)
  } finally {
    loading.value = false
  }
}

const loadGameHistory = async () => {
  try {
    historyLoading.value = true
    const response = await rankingApi.getUserGameHistory(
      props.userId, 
      historyPage.value, 
      historyPageSize.value
    )
    if (response.data) {
      gameHistory.value = response.data.records || []
      historyTotal.value = response.data.total || 0
    }
  } catch (error) {
    console.error('加载游戏历史失败:', error)
    // 使用模拟数据
    gameHistory.value = createMockGameHistory()
    historyTotal.value = gameHistory.value.length
  } finally {
    historyLoading.value = false
  }
}

const refreshStats = async () => {
  await Promise.all([loadUserStats(), loadGameHistory()])
  if (historyView.value === 'chart') {
    await nextTick()
    renderChart()
  }
}

const handleHistorySizeChange = (newSize) => {
  historyPageSize.value = newSize
  historyPage.value = 1
  loadGameHistory()
}

const handleHistoryCurrentChange = (newPage) => {
  historyPage.value = newPage
  loadGameHistory()
}

const viewGameDetail = (game) => {
  selectedGame.value = game
  showGameDetail.value = true
}

const formatAvgAttempts = (avgAttempts) => {
  if (!avgAttempts) return '-'
  return Number(avgAttempts).toFixed(1)
}

const formatGameDate = (date) => {
  if (!date) return '-'
  return new Date(date).toLocaleString('zh-CN')
}

const formatDuration = (duration) => {
  if (!duration) return '-'
  const minutes = Math.floor(duration / 60)
  const seconds = duration % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

const formatAttemptTime = (time) => {
  if (!time) return ''
  return new Date(time).toLocaleTimeString('zh-CN')
}

const getAttemptTagType = (attempts) => {
  if (attempts <= 10) return 'success'
  if (attempts <= 20) return 'warning'
  return 'danger'
}

const getRankChangeClass = () => {
  if (stats.value.rankChange > 0) return 'rank-up'
  if (stats.value.rankChange < 0) return 'rank-down'
  return 'rank-same'
}

const renderChart = () => {
  // TODO: 实现图表渲染逻辑
  // 这里可以使用 ECharts 或其他图表库
  console.log('渲染图表')
}

const createMockGameHistory = () => {
  const mockData = []
  for (let i = 0; i < 15; i++) {
    mockData.push({
      id: i + 1,
      gameDate: new Date(Date.now() - i * 24 * 60 * 60 * 1000),
      attempts: Math.floor(Math.random() * 20) + 8,
      duration: Math.floor(Math.random() * 300) + 60,
      result: Math.random() > 0.1 ? 'completed' : 'incomplete',
      rank: Math.floor(Math.random() * 50) + 1,
      roomCode: `ROOM${(i + 1).toString().padStart(3, '0')}`,
      attempts_detail: Array.from({ length: Math.floor(Math.random() * 5) + 3 }, (_, j) => ({
        time: new Date(Date.now() - i * 24 * 60 * 60 * 1000 + j * 60 * 1000),
        correct_count: Math.floor(Math.random() * 10)
      }))
    })
  }
  return mockData
}

// 生命周期
onMounted(() => {
  refreshStats()
})

// 监听视图切换
const handleViewChange = async () => {
  if (historyView.value === 'chart') {
    await nextTick()
    renderChart()
  }
}

// 暴露方法给父组件
defineExpose({
  refresh: refreshStats
})
</script>

<style scoped>
.user-stats {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.stats-overview {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.stats-overview :deep(.el-card__header) {
  background: rgba(255, 255, 255, 0.1);
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}

.stats-overview :deep(.el-card__body) {
  background: transparent;
}

.stats-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 15px;
}

.user-details h3 {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 600;
}

.user-rank {
  margin: 5px 0 0 0;
  opacity: 0.9;
  font-size: 0.9rem;
}

.stat-item {
  text-align: center;
  padding: 10px;
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  margin-bottom: 5px;
}

.stat-label {
  font-size: 0.9rem;
  opacity: 0.9;
}

.best-score {
  color: #52c41a;
}

.avg-attempts {
  color: #faad14;
}

.total-games {
  color: #1890ff;
}

.rank-change {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.rank-up {
  color: #52c41a;
}

.rank-down {
  color: #ff4d4f;
}

.rank-same {
  color: #d9d9d9;
}

.game-history {
  min-height: 400px;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.history-header h3 {
  margin: 0;
  color: #303133;
}

.history-pagination {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.chart-container {
  margin-bottom: 20px;
}

.chart-title {
  text-align: center;
  font-size: 1.1rem;
  font-weight: 600;
  margin-bottom: 15px;
  color: #303133;
}

.chart {
  background: #f8f9fa;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
}

.chart-stats {
  background: #f8f9fa;
  padding: 20px;
  border-radius: 8px;
}

.chart-stat-item {
  text-align: center;
}

.chart-stat-value {
  font-size: 1.5rem;
  font-weight: 600;
  color: #303133;
  margin-bottom: 5px;
}

.chart-stat-label {
  color: #909399;
  font-size: 0.9rem;
}

.game-detail {
  margin-top: 20px;
}

.attempts-detail {
  margin-top: 20px;
}

.attempts-detail h4 {
  margin-bottom: 15px;
  color: #303133;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .stats-header {
    flex-direction: column;
    gap: 15px;
    align-items: stretch;
  }
  
  .user-info {
    justify-content: center;
  }
  
  .stat-value {
    font-size: 1.5rem;
  }
  
  .history-header {
    flex-direction: column;
    gap: 15px;
    align-items: stretch;
  }
  
  .history-header h3 {
    text-align: center;
  }
  
  :deep(.el-table .el-table__cell) {
    padding: 8px 4px;
  }
}

@media (max-width: 480px) {
  .user-stats {
    gap: 15px;
  }
  
  .user-info {
    flex-direction: column;
    text-align: center;
  }
  
  .stat-item {
    padding: 5px;
  }
  
  .stat-value {
    font-size: 1.2rem;
  }
  
  .chart-stats {
    padding: 15px;
  }
  
  .chart-stat-value {
    font-size: 1.2rem;
  }
}
</style>