<template>
  <div class="game-container">
    <el-card class="game-card">
      <template #header>
        <div class="card-header">
          <h1>🀄 麻将排序对战游戏</h1>
          <div class="game-info">
            <span class="attempts">尝试次数: {{ gameStore.attempts }}</span>
            <span class="status" :class="statusClass">{{ statusText }}</span>
          </div>
        </div>
      </template>

      <!-- A玩家区域 -->
      <div class="player-section">
        <h2 class="player-title">🎯 你的牌序 (A玩家 - {{ gameStore.isLocked ? '已锁定' : '点击两张牌进行交换' }})</h2>
        <div v-if="!gameStore.isLocked" class="operation-tip">
          💡 操作提示：点击第一张牌选中，再点击第二张牌进行交换
        </div>
        <div class="cards-container">
          <div class="card-list">
            <div 
              v-for="(card, index) in gameStore.playerACards" 
              :key="card.id"
              class="card" 
              :class="{ 
                'locked': gameStore.isLocked,
                'selected': selectedCardIndex === index 
              }"
              @click="!gameStore.isLocked && selectCard(index)"
            >
              <div class="card-number">{{ card.number }}</div>
              <div class="card-suit" :class="card.suitClass">{{ card.suit }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- B玩家区域 -->
      <div class="player-section">
        <h2 class="player-title">🎮 B玩家 (挑战者的牌 - 需要猜测你的顺序)</h2>
        <div class="cards-container">
          <div class="hidden-cards">
            <div v-for="i in 10" :key="i" class="card-back">?</div>
          </div>
        </div>
      </div>

      <!-- 控制按钮 -->
      <div class="controls">
        <el-button type="primary" @click="createRoom" :loading="loading" v-if="!gameStore.currentRoom">
          创建游戏房间
        </el-button>
        
        <template v-if="gameStore.currentRoom && !gameStore.isLocked">
          <el-button type="warning" @click="lockAndInvite" :loading="loading">
            邀请朋友挑战
          </el-button>
        </template>
        
        <template v-if="gameStore.isLocked">
          <el-button type="info" @click="showInviteDialog = true">
            查看邀请链接
          </el-button>
          <el-button type="success" @click="unlockCards" :loading="loading">
            解锁牌序
          </el-button>
        </template>
        
        <el-button type="default" @click="resetGame">
          重新开始
        </el-button>
        
        <el-button type="info" @click="goHome">
          返回首页
        </el-button>
      </div>
    </el-card>

    <!-- 邀请链接对话框 -->
    <el-dialog v-model="showInviteDialog" title="邀请朋友" width="500px">
      <div class="invite-content">
        <p>分享以下链接给朋友，让他们来挑战你设定的牌序：</p>
        <el-input 
          v-model="inviteLink" 
          readonly 
          class="invite-link"
        >
          <template #append>
            <el-button @click="copyLink">复制</el-button>
          </template>
        </el-input>
        <p class="invite-tip">房间码: <strong>{{ gameStore.currentRoom?.roomCode }}</strong></p>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '../stores/game'
import { ElMessage } from 'element-plus'
// import draggable from 'vuedraggable'

const router = useRouter()
const gameStore = useGameStore()

const loading = ref(false)
const showInviteDialog = ref(false)
const selectedCardIndex = ref(-1)

const statusText = computed(() => {
  if (!gameStore.currentRoom) return '设定好牌序后创建游戏房间'
  if (gameStore.isLocked) return '牌序已锁定！分享链接给朋友来挑战'
  return '你是A玩家，设定好牌序后邀请朋友来挑战'
})

const statusClass = computed(() => {
  if (gameStore.isLocked) return 'locked'
  return ''
})

const inviteLink = computed(() => {
  if (!gameStore.currentRoom) return ''
  return `${window.location.origin}/challenge/${gameStore.currentRoom.roomCode}`
})

// 创建游戏房间
const createRoom = async () => {
  try {
    loading.value = true
    await gameStore.createRoom()
    ElMessage.success('游戏房间创建成功！')
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}

// 锁定并邀请
const lockAndInvite = async () => {
  try {
    loading.value = true
    await gameStore.lockCards()
    showInviteDialog.value = true
    ElMessage.success('牌序已锁定，可以邀请朋友了！')
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}

// 解锁牌序
const unlockCards = async () => {
  try {
    loading.value = true
    await gameStore.unlockCards()
    ElMessage.success('牌序已解锁！')
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}

// 复制链接
const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(inviteLink.value)
    ElMessage.success('链接已复制到剪贴板！')
  } catch (error) {
    ElMessage.error('复制失败，请手动复制')
  }
}

// 重置游戏
const resetGame = async () => {
  try {
    gameStore.resetGame()
    await gameStore.initGame()
    ElMessage.success('游戏已重置！')
  } catch (error) {
    ElMessage.error(error.message)
  }
}

// 返回首页
const goHome = () => {
  router.push('/')
}

// 选择牌
const selectCard = (index) => {
  console.log('点击了牌:', index, '当前选中:', selectedCardIndex.value)
  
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
}

// 初始化
onMounted(async () => {
  if (gameStore.playerACards.length === 0) {
    try {
      await gameStore.initGame()
    } catch (error) {
      ElMessage.error(error.message)
    }
  }
})
</script>

<style scoped>
.game-container {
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
}

.status.locked {
  color: #f39c12;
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

.card:hover:not(.locked) {
  transform: translateY(-5px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2);
  border-color: #3498db;
}

.card.locked {
  opacity: 0.7;
  cursor: not-allowed;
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

.invite-content {
  text-align: center;
}

.invite-content p {
  margin-bottom: 15px;
  color: #5a6c7d;
}

.invite-link {
  margin: 20px 0;
}

.invite-tip {
  margin-top: 15px;
  font-size: 1.1em;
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
}
</style>