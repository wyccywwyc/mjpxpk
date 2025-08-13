<template>
  <div class="ranking-page">
    <div class="page-header">
      <h1>排行榜</h1>
      <p class="page-description">查看所有玩家的游戏成绩和排名</p>
    </div>

    <div class="ranking-container">
      <RankingBoard ref="rankingBoardRef" />
    </div>

    <!-- 返回按钮 -->
    <div class="back-button-container">
      <el-button @click="goBack" icon="ArrowLeft">
        返回主页
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft } from '@element-plus/icons-vue'
import RankingBoard from '../components/RankingBoard.vue'

const router = useRouter()
const rankingBoardRef = ref()

const goBack = () => {
  router.push('/')
}

// 页面激活时刷新数据
const refreshData = () => {
  if (rankingBoardRef.value) {
    rankingBoardRef.value.refresh()
  }
}

// 暴露刷新方法
defineExpose({
  refresh: refreshData
})
</script>

<style scoped>
.ranking-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.page-header {
  text-align: center;
  margin-bottom: 30px;
  color: white;
}

.page-header h1 {
  font-size: 2.5rem;
  margin: 0 0 10px 0;
  font-weight: 700;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
}

.page-description {
  font-size: 1.1rem;
  margin: 0;
  opacity: 0.9;
}

.ranking-container {
  max-width: 1200px;
  margin: 0 auto;
}

.back-button-container {
  text-align: center;
  margin-top: 30px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .ranking-page {
    padding: 15px;
  }
  
  .page-header h1 {
    font-size: 2rem;
  }
  
  .page-description {
    font-size: 1rem;
  }
  
  .ranking-container {
    margin: 0;
  }
}

@media (max-width: 480px) {
  .ranking-page {
    padding: 10px;
  }
  
  .page-header h1 {
    font-size: 1.8rem;
  }
  
  .page-header {
    margin-bottom: 20px;
  }
}
</style>