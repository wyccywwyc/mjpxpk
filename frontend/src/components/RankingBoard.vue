<template>
  <div class="ranking-board">
    <div class="ranking-header">
      <h2>排行榜</h2>
      <el-button 
        type="primary" 
        size="small" 
        @click="refreshRankings"
        :loading="refreshing"
        icon="Refresh"
      >
        刷新
      </el-button>
    </div>

    <div class="ranking-content">
      <el-table 
        :data="rankings" 
        stripe 
        v-loading="loading"
        element-loading-text="加载排行榜中..."
        class="ranking-table"
        :row-class-name="getRowClassName"
      >
        <el-table-column prop="rank" label="排名" width="80" align="center">
          <template #default="{ row }">
            <div class="rank-cell">
              <el-icon v-if="row.rank === 1" class="rank-icon gold">
                <Trophy />
              </el-icon>
              <el-icon v-else-if="row.rank === 2" class="rank-icon silver">
                <Trophy />
              </el-icon>
              <el-icon v-else-if="row.rank === 3" class="rank-icon bronze">
                <Trophy />
              </el-icon>
              <span class="rank-number">{{ row.rank }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="username" label="用户名" min-width="120">
          <template #default="{ row }">
            <div class="username-cell">
              <span class="username">{{ row.displayName || row.username }}</span>
              <el-tag v-if="row.isCurrentUser" type="success" size="small">
                我
              </el-tag>
            </div>
          </template>
        </el-table-column>

        <el-table-column 
          prop="bestScore" 
          label="最佳成绩" 
          width="100" 
          align="center"
          sortable
        >
          <template #default="{ row }">
            <span class="best-score">{{ row.bestScore || '-' }}</span>
          </template>
        </el-table-column>

        <el-table-column 
          prop="avgAttempts" 
          label="平均尝试" 
          width="100" 
          align="center"
          sortable
        >
          <template #default="{ row }">
            <span class="avg-attempts">{{ formatAvgAttempts(row.avgAttempts) }}</span>
          </template>
        </el-table-column>

        <el-table-column 
          prop="totalGames" 
          label="游戏次数" 
          width="100" 
          align="center"
          sortable
        >
          <template #default="{ row }">
            <span class="total-games">{{ row.totalGames || 0 }}</span>
          </template>
        </el-table-column>

        <el-table-column 
          prop="lastGameTime" 
          label="最后游戏" 
          width="120" 
          align="center"
        >
          <template #default="{ row }">
            <span class="last-game-time">{{ formatTime(row.lastGameTime) }}</span>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <!-- 空状态 -->
    <el-empty 
      v-if="!loading && rankings.length === 0" 
      description="暂无排行榜数据"
      :image-size="100"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Trophy, Refresh } from '@element-plus/icons-vue'
import { rankingApi } from '../api/ranking'
import { useGameStore } from '../stores/game'

const gameStore = useGameStore()

// 响应式数据
const rankings = ref([])
const loading = ref(false)
const refreshing = ref(false)
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 计算属性
const currentUserId = computed(() => gameStore.currentUser?.id)

// 方法
const loadRankings = async () => {
  try {
    loading.value = true
    const response = await rankingApi.getLeaderboard(currentPage.value, pageSize.value)
    
    if (response && response.data) {
      rankings.value = response.data.records || response.data || []
      total.value = response.data.total || rankings.value.length || 0
      
      // 标记当前用户
      if (currentUserId.value) {
        rankings.value.forEach(item => {
          item.isCurrentUser = item.userId === currentUserId.value
        })
      }
      
      console.log('排行榜数据加载成功:', {
        total: total.value,
        records: rankings.value.length,
        currentPage: currentPage.value
      })
    } else {
      console.warn('排行榜响应数据为空')
      rankings.value = []
      total.value = 0
    }
  } catch (error) {
    console.error('加载排行榜失败:', error)
    ElMessage.error('加载排行榜失败，请检查网络连接或稍后重试')
    // 设置空数据
    rankings.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const refreshRankings = async () => {
  try {
    refreshing.value = true
    await rankingApi.refreshRankings()
    ElMessage.success('排行榜已刷新')
    await loadRankings()
  } catch (error) {
    console.error('刷新排行榜失败:', error)
    ElMessage.error('刷新排行榜失败: ' + error.message)
  } finally {
    refreshing.value = false
  }
}

const handleSizeChange = (newSize) => {
  pageSize.value = newSize
  currentPage.value = 1
  loadRankings()
}

const handleCurrentChange = (newPage) => {
  currentPage.value = newPage
  loadRankings()
}

const getRowClassName = ({ row }) => {
  if (row.isCurrentUser) {
    return 'current-user-row'
  }
  return ''
}

const formatAvgAttempts = (avgAttempts) => {
  if (!avgAttempts) return '-'
  return Number(avgAttempts).toFixed(1)
}

const formatTime = (time) => {
  if (!time) return '-'
  const date = new Date(time)
  const now = new Date()
  const diff = now - date
  
  if (diff < 60000) { // 1分钟内
    return '刚刚'
  } else if (diff < 3600000) { // 1小时内
    return Math.floor(diff / 60000) + '分钟前'
  } else if (diff < 86400000) { // 1天内
    return Math.floor(diff / 3600000) + '小时前'
  } else if (diff < 604800000) { // 1周内
    return Math.floor(diff / 86400000) + '天前'
  } else {
    return date.toLocaleDateString()
  }
}

// 生命周期
onMounted(() => {
  loadRankings()
})

// 暴露方法给父组件
defineExpose({
  refresh: loadRankings
})
</script>

<style scoped>
.ranking-board {
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.ranking-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.ranking-header h2 {
  margin: 0;
  color: #303133;
  font-size: 20px;
  font-weight: 600;
}

.ranking-content {
  min-height: 400px;
}

.ranking-table {
  width: 100%;
}

.rank-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.rank-icon {
  font-size: 16px;
}

.rank-icon.gold {
  color: #ffd700;
}

.rank-icon.silver {
  color: #c0c0c0;
}

.rank-icon.bronze {
  color: #cd7f32;
}

.rank-number {
  font-weight: 600;
  font-size: 14px;
}

.username-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.username {
  font-weight: 500;
}

.best-score {
  font-weight: 600;
  color: #67c23a;
}

.avg-attempts {
  color: #909399;
}

.total-games {
  color: #409eff;
}

.last-game-time {
  color: #909399;
  font-size: 12px;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

/* 当前用户行高亮 */
:deep(.current-user-row) {
  background-color: #f0f9ff !important;
}

:deep(.current-user-row:hover) {
  background-color: #e1f5fe !important;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .ranking-board {
    padding: 15px;
  }
  
  .ranking-header {
    flex-direction: column;
    gap: 15px;
    align-items: stretch;
  }
  
  .ranking-header h2 {
    text-align: center;
  }
  
  :deep(.el-table__header-wrapper) {
    font-size: 12px;
  }
  
  :deep(.el-table__body-wrapper) {
    font-size: 12px;
  }
  
  .pagination-wrapper {
    margin-top: 15px;
  }
  
  :deep(.el-pagination) {
    justify-content: center;
  }
  
  :deep(.el-pagination .el-pagination__sizes) {
    display: none;
  }
  
  :deep(.el-pagination .el-pagination__jump) {
    display: none;
  }
}

@media (max-width: 480px) {
  .ranking-board {
    padding: 10px;
  }
  
  :deep(.el-table .el-table__cell) {
    padding: 8px 4px;
  }
  
  .rank-cell {
    flex-direction: column;
    gap: 2px;
  }
  
  .username-cell {
    flex-direction: column;
    gap: 4px;
    align-items: flex-start;
  }
}
</style>