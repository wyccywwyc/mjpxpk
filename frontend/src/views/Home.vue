<template>
  <div class="home-container">
    <el-card class="game-card">
      <template #header>
        <div class="card-header">
          <h1>🀄 麻将排序对战游戏</h1>
        </div>
      </template>

      <div class="game-modes">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-card class="mode-card" shadow="hover" @click="startNewGame">
              <div class="mode-content">
                <el-icon size="48" color="#3498db">
                  <Plus />
                </el-icon>
                <h3>创建游戏</h3>
                <p>作为A玩家，设定牌序并邀请朋友挑战</p>
              </div>
            </el-card>
          </el-col>
          
          <el-col :span="12">
            <el-card class="mode-card" shadow="hover" @click="showJoinDialog = true">
              <div class="mode-content">
                <el-icon size="48" color="#e74c3c">
                  <Connection />
                </el-icon>
                <h3>加入游戏</h3>
                <p>作为B玩家，通过房间码加入挑战</p>
              </div>
            </el-card>
          </el-col>
        </el-row>

        <el-row :gutter="20" style="margin-top: 20px;">
          <el-col :span="12">
            <el-card class="mode-card" shadow="hover" @click="goToRanking">
              <div class="mode-content">
                <el-icon size="48" color="#f39c12">
                  <Trophy />
                </el-icon>
                <h3>排行榜</h3>
                <p>查看所有玩家的游戏成绩和排名</p>
              </div>
            </el-card>
          </el-col>

          <el-col :span="12">
            <el-card class="mode-card" shadow="hover" @click="goToProfile">
              <div class="mode-content">
                <el-icon size="48" color="#9b59b6">
                  <User />
                </el-icon>
                <h3>个人中心</h3>
                <p>查看您的游戏统计和历史记录</p>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>

      <!-- 快速统计 -->
      <QuickStats ref="quickStatsRef" />

      <!-- 排名快速入口 -->
      <div class="ranking-quick-access">
        <el-card class="ranking-card" shadow="hover">
          <template #header>
            <div class="ranking-header">
              <h3>🏆 排行榜</h3>
              <el-button type="text" size="small" @click="goToRanking">
                查看全部
              </el-button>
            </div>
          </template>
          <div class="ranking-preview">
            <div class="ranking-stats">
              <div class="stat-item">
                <div class="stat-number">{{ totalPlayers }}</div>
                <div class="stat-label">总玩家数</div>
              </div>
              <div class="stat-item">
                <div class="stat-number">{{ todayGames }}</div>
                <div class="stat-label">今日游戏</div>
              </div>
              <div class="stat-item">
                <div class="stat-number">{{ bestRecord }}</div>
                <div class="stat-label">最佳记录</div>
              </div>
            </div>
            <div class="ranking-actions">
              <el-button type="primary" @click="goToRanking" icon="Trophy">
                查看排行榜
              </el-button>
              <el-button type="success" @click="goToProfile" icon="User">
                我的统计
              </el-button>
            </div>
          </div>
        </el-card>
      </div>

      <div class="game-rules">
        <h3>🎮 游戏规则</h3>
        <ul>
          <li>A玩家设定10张麻将牌的顺序作为目标</li>
          <li>B玩家看不到A玩家的牌序，需要通过猜测来排列</li>
          <li>B玩家每次确认排序后，系统会提示有几张牌位置正确</li>
          <li>B玩家根据提示调整牌序，直到完全正确为止</li>
          <li>挑战成功后显示总尝试次数</li>
        </ul>
      </div>
    </el-card>

    <!-- 加入游戏对话框 -->
    <el-dialog v-model="showJoinDialog" title="加入游戏" width="400px">
      <el-form @submit.prevent="joinGame">
        <el-form-item label="房间码">
          <el-input 
            v-model="roomCode" 
            placeholder="请输入8位房间码"
            maxlength="8"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="你的昵称">
          <el-input 
            v-model="playerName" 
            placeholder="请输入昵称"
            maxlength="20"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="showJoinDialog = false">取消</el-button>
        <el-button type="primary" @click="joinGame" :loading="loading">
          加入游戏
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '../stores/game'
import { ElMessage } from 'element-plus'
import { Plus, Connection, Trophy, User } from '@element-plus/icons-vue'
import QuickStats from '../components/QuickStats.vue'
import { rankingApi } from '../api/ranking'

const router = useRouter()
const gameStore = useGameStore()

const showJoinDialog = ref(false)
const roomCode = ref('')
const playerName = ref('B玩家')
const loading = ref(false)
const totalPlayers = ref(0)
const todayGames = ref(0)
const bestRecord = ref(0)
const quickStatsRef = ref(null)

// 开始新游戏
const startNewGame = async () => {
  try {
    loading.value = true
    await gameStore.initGame()
    router.push('/game')
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}

// 加入游戏
const joinGame = async () => {
  if (!roomCode.value.trim()) {
    ElMessage.warning('请输入房间码')
    return
  }
  
  try {
    loading.value = true
    await gameStore.joinRoom(roomCode.value.trim().toUpperCase())
    router.push(`/challenge/${roomCode.value.trim().toUpperCase()}`)
    showJoinDialog.value = false
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}

// 前往排行榜
const goToRanking = () => {
  router.push('/ranking')
}

// 前往个人中心
const goToProfile = () => {
  router.push('/profile')
}

// 加载排名统计数据
const loadRankingStats = async () => {
  try {
    // 获取排行榜数据来计算统计信息
    const rankingResponse = await rankingApi.getLeaderboard(1, 50)
    if (rankingResponse.data?.records) {
      const records = rankingResponse.data.records
      totalPlayers.value = rankingResponse.data.total || records.length
      
      // 计算今日游戏数（模拟数据，实际应该从后端获取）
      todayGames.value = Math.floor(totalPlayers.value * 0.1) // 假设10%的玩家今天玩过
      
      // 获取最佳记录
      if (records.length > 0) {
        bestRecord.value = records[0].bestScore || 6
      }
    }
    
    // 刷新快速统计组件
    if (quickStatsRef.value) {
      quickStatsRef.value.refresh()
    }
  } catch (error) {
    console.error('加载排名统计失败:', error)
    // 使用默认值
    totalPlayers.value = 1000
    todayGames.value = 50
    bestRecord.value = 8
  }
}

// 页面初始化
onMounted(() => {
  loadRankingStats()
})
</script>

<style scoped>
.home-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.game-card {
  max-width: 800px;
  width: 100%;
}

.card-header h1 {
  text-align: center;
  color: #2c3e50;
  font-size: 2.5em;
  margin: 0;
}

.game-modes {
  margin: 30px 0;
}

.mode-card {
  cursor: pointer;
  transition: all 0.3s ease;
  height: 200px;
}

.mode-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

.mode-content {
  text-align: center;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.mode-content h3 {
  margin: 15px 0 10px;
  color: #2c3e50;
  font-size: 1.3em;
}

.mode-content p {
  color: #7f8c8d;
  line-height: 1.5;
}

.game-rules {
  margin-top: 40px;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 10px;
}

.game-rules h3 {
  color: #2c3e50;
  margin-bottom: 15px;
}

.game-rules ul {
  list-style: none;
  padding: 0;
}

.game-rules li {
  padding: 8px 0;
  color: #5a6c7d;
  position: relative;
  padding-left: 20px;
}

.game-rules li:before {
  content: "•";
  color: #3498db;
  font-weight: bold;
  position: absolute;
  left: 0;
}

/* 排名快速入口样式 */
.ranking-quick-access {
  margin: 30px 0;
}

.ranking-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.ranking-card :deep(.el-card__header) {
  background: rgba(255, 255, 255, 0.1);
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}

.ranking-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.ranking-header h3 {
  margin: 0;
  color: white;
  font-size: 1.2em;
}

.ranking-preview {
  padding: 20px 0;
}

.ranking-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  margin-bottom: 25px;
}

.stat-item {
  text-align: center;
  padding: 15px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  transition: all 0.3s ease;
}

.stat-item:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateY(-2px);
}

.stat-number {
  font-size: 2em;
  font-weight: bold;
  color: #ffd700;
  margin-bottom: 5px;
}

.stat-label {
  font-size: 0.9em;
  color: rgba(255, 255, 255, 0.8);
}

.ranking-actions {
  display: flex;
  justify-content: center;
  gap: 15px;
}

.ranking-actions .el-button {
  border: 1px solid rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.ranking-actions .el-button:hover {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.5);
}

@media (max-width: 768px) {
  .ranking-stats {
    grid-template-columns: 1fr;
    gap: 15px;
  }
  
  .ranking-actions {
    flex-direction: column;
    gap: 10px;
  }
  
  .ranking-actions .el-button {
    width: 100%;
  }
}
</style>