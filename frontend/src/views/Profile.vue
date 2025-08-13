<template>
  <div class="profile-page">
    <div class="page-header">
      <h1>个人中心</h1>
      <p class="page-description">查看您的游戏统计和历史记录</p>
    </div>

    <div class="profile-container">
      <UserStats 
        v-if="currentUserId" 
        :userId="currentUserId" 
        ref="userStatsRef" 
      />
      
      <!-- 未登录状态 -->
      <el-card v-else class="no-user-card">
        <div class="no-user-content">
          <el-icon size="64" color="#d9d9d9">
            <User />
          </el-icon>
          <h3>请先注册或登录</h3>
          <p>注册后即可查看您的游戏统计和排名信息</p>
          <el-button type="primary" @click="goToHome">
            返回主页
          </el-button>
        </div>
      </el-card>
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
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, User } from '@element-plus/icons-vue'
import UserStats from '../components/UserStats.vue'
import { useGameStore } from '../stores/game'

const router = useRouter()
const gameStore = useGameStore()
const userStatsRef = ref()

// 计算属性
const currentUserId = computed(() => {
  return gameStore.currentUser?.id
})

// 方法
const goBack = () => {
  router.push('/')
}

const goToHome = () => {
  router.push('/')
}

// 页面激活时刷新数据
const refreshData = () => {
  if (userStatsRef.value) {
    userStatsRef.value.refresh()
  }
}

// 暴露刷新方法
defineExpose({
  refresh: refreshData
})
</script>

<style scoped>
.profile-page {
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

.profile-container {
  max-width: 1200px;
  margin: 0 auto;
}

.no-user-card {
  max-width: 400px;
  margin: 0 auto;
}

.no-user-content {
  text-align: center;
  padding: 40px 20px;
}

.no-user-content h3 {
  margin: 20px 0 10px 0;
  color: #303133;
  font-size: 1.3rem;
}

.no-user-content p {
  color: #909399;
  margin-bottom: 30px;
  line-height: 1.6;
}

.back-button-container {
  text-align: center;
  margin-top: 30px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .profile-page {
    padding: 15px;
  }
  
  .page-header h1 {
    font-size: 2rem;
  }
  
  .page-description {
    font-size: 1rem;
  }
  
  .profile-container {
    margin: 0;
  }
  
  .no-user-content {
    padding: 30px 15px;
  }
}

@media (max-width: 480px) {
  .profile-page {
    padding: 10px;
  }
  
  .page-header h1 {
    font-size: 1.8rem;
  }
  
  .page-header {
    margin-bottom: 20px;
  }
  
  .no-user-content {
    padding: 20px 10px;
  }
}
</style>