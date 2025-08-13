<template>
  <el-dialog 
    v-model="visible" 
    title="欢迎来到麻将排序挑战" 
    width="400px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    :show-close="false"
  >
    <div class="registration-content">
      <div class="welcome-text">
        <p>🎮 你的朋友邀请你来挑战麻将排序游戏！</p>
        <p>请输入你的用户名，我们会记录你的游戏成绩并加入排行榜。</p>
      </div>
      
      <el-form 
        :model="form" 
        :rules="rules" 
        ref="formRef"
        label-width="80px"
        @submit.prevent="submitRegistration"
      >
        <el-form-item label="用户名" prop="username">
          <el-input 
            v-model="form.username" 
            placeholder="2-20个字符，支持中英文数字"
            maxlength="20"
            show-word-limit
            @input="validateUsername"
          />
          <div v-if="usernameStatus" class="username-status" :class="usernameStatus.type">
            {{ usernameStatus.message }}
          </div>
        </el-form-item>
        
        <el-form-item label="显示名" prop="displayName">
          <el-input 
            v-model="form.displayName" 
            placeholder="可选，用于显示的昵称"
            maxlength="50"
          />
        </el-form-item>
      </el-form>
      
      <div class="privacy-notice">
        <el-icon><InfoFilled /></el-icon>
        <span>我们只会记录你的游戏成绩，不会收集其他个人信息。</span>
      </div>
    </div>
    
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="skipRegistration" :loading="loading">
          跳过注册
        </el-button>
        <el-button 
          type="primary" 
          @click="submitRegistration" 
          :loading="loading"
          :disabled="!isFormValid"
        >
          开始游戏
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { InfoFilled } from '@element-plus/icons-vue'
import { userApi } from '../api/user'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  roomCode: {
    type: String,
    required: true
  }
})

const emit = defineEmits(['update:modelValue', 'registered', 'skipped'])

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const formRef = ref()
const loading = ref(false)
const usernameStatus = ref(null)

const form = ref({
  username: '',
  displayName: ''
})

const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 2, max: 20, message: '用户名长度在 2 到 20 个字符', trigger: 'blur' },
    { pattern: /^[\u4e00-\u9fa5a-zA-Z0-9_]+$/, message: '用户名只能包含中文、英文、数字和下划线', trigger: 'blur' }
  ]
}

const isFormValid = computed(() => {
  return form.value.username.length >= 2 && 
         form.value.username.length <= 20 && 
         /^[\u4e00-\u9fa5a-zA-Z0-9_]+$/.test(form.value.username)
})

// 实时验证用户名
const validateUsername = async () => {
  if (!form.value.username) {
    usernameStatus.value = null
    return
  }
  
  if (form.value.username.length < 2) {
    usernameStatus.value = {
      type: 'warning',
      message: '用户名至少需要2个字符'
    }
    return
  }
  
  if (!/^[\u4e00-\u9fa5a-zA-Z0-9_]+$/.test(form.value.username)) {
    usernameStatus.value = {
      type: 'error',
      message: '用户名只能包含中文、英文、数字和下划线'
    }
    return
  }
  
  try {
    const response = await userApi.checkUsernameAvailable(form.value.username)
    if (response.data) {
      usernameStatus.value = {
        type: 'success',
        message: '用户名可用'
      }
    } else {
      usernameStatus.value = {
        type: 'info',
        message: '用户名已存在，系统会自动添加后缀'
      }
    }
  } catch (error) {
    console.warn('检查用户名失败:', error)
    usernameStatus.value = null
  }
}

// 提交注册
const submitRegistration = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    loading.value = true
    
    const registrationData = {
      username: form.value.username,
      displayName: form.value.displayName || form.value.username,
      roomCode: props.roomCode
    }
    
    const response = await userApi.registerUser(registrationData)
    
    ElMessage.success('注册成功！欢迎来到游戏！')
    emit('registered', response.data)
    visible.value = false
    
  } catch (error) {
    console.error('注册失败:', error)
    if (error.response?.data?.message) {
      ElMessage.error(error.response.data.message)
    } else if (error.message) {
      ElMessage.error(error.message)
    } else {
      ElMessage.error('注册失败，请重试')
    }
  } finally {
    if (loading.value) {
      loading.value = false
    }
  }
}

// 跳过注册
const skipRegistration = async () => {
  try {
    loading.value = true
    
    const response = await userApi.createAnonymousUser()
    
    ElMessage.info('已为你创建游客账号')
    emit('skipped', response.data)
    visible.value = false
    
  } catch (error) {
    ElMessage.error('创建游客账号失败，请重试')
  } finally {
    loading.value = false
  }
}

// 监听用户名变化，延迟验证
let validateTimer = null
watch(() => form.value.username, () => {
  if (validateTimer) {
    clearTimeout(validateTimer)
  }
  validateTimer = setTimeout(validateUsername, 500)
})
</script>

<style scoped>
.registration-content {
  padding: 10px 0;
}

.welcome-text {
  margin-bottom: 20px;
  text-align: center;
  color: #606266;
  line-height: 1.6;
}

.welcome-text p {
  margin: 8px 0;
}

.username-status {
  font-size: 12px;
  margin-top: 5px;
  padding: 2px 0;
}

.username-status.success {
  color: #67c23a;
}

.username-status.warning {
  color: #e6a23c;
}

.username-status.error {
  color: #f56c6c;
}

.username-status.info {
  color: #909399;
}

.privacy-notice {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 15px;
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
  font-size: 12px;
  color: #909399;
}

.dialog-footer {
  display: flex;
  justify-content: space-between;
}

.dialog-footer .el-button {
  flex: 1;
  margin: 0 5px;
}
</style>