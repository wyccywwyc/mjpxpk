<template>
  <div class="share-button">
    <el-dropdown @command="handleShare" trigger="click">
      <el-button :type="type" :size="size" :icon="Share">
        {{ text }}
        <el-icon class="el-icon--right">
          <ArrowDown />
        </el-icon>
      </el-button>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item command="copy">
            <el-icon><DocumentCopy /></el-icon>
            复制链接
          </el-dropdown-item>
          <el-dropdown-item command="native" v-if="canNativeShare">
            <el-icon><Share /></el-icon>
            系统分享
          </el-dropdown-item>
          <el-dropdown-item command="weibo" divided>
            <el-icon><ChatDotRound /></el-icon>
            分享到微博
          </el-dropdown-item>
          <el-dropdown-item command="qq">
            <el-icon><ChatRound /></el-icon>
            分享到QQ
          </el-dropdown-item>
          <el-dropdown-item command="wechat">
            <el-icon><ChatLineRound /></el-icon>
            分享到微信
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { 
  Share, 
  ArrowDown, 
  DocumentCopy, 
  ChatDotRound, 
  ChatRound, 
  ChatLineRound 
} from '@element-plus/icons-vue'

const props = defineProps({
  text: {
    type: String,
    default: '分享'
  },
  type: {
    type: String,
    default: 'primary'
  },
  size: {
    type: String,
    default: 'default'
  },
  shareTitle: {
    type: String,
    default: '麻将排序挑战'
  },
  shareText: {
    type: String,
    required: true
  },
  shareUrl: {
    type: String,
    default: () => window.location.href
  }
})

const emit = defineEmits(['shared'])

const canNativeShare = computed(() => {
  return navigator.share && navigator.canShare
})

const handleShare = async (command) => {
  try {
    switch (command) {
      case 'copy':
        await copyToClipboard()
        break
      case 'native':
        await nativeShare()
        break
      case 'weibo':
        shareToWeibo()
        break
      case 'qq':
        shareToQQ()
        break
      case 'wechat':
        shareToWechat()
        break
    }
    emit('shared', command)
  } catch (error) {
    console.error('分享失败:', error)
    ElMessage.error('分享失败，请重试')
  }
}

const copyToClipboard = async () => {
  const fullText = `${props.shareText}\n${props.shareUrl}`
  try {
    await navigator.clipboard.writeText(fullText)
    ElMessage.success('内容已复制到剪贴板！')
  } catch (error) {
    // 降级方案
    const textArea = document.createElement('textarea')
    textArea.value = fullText
    document.body.appendChild(textArea)
    textArea.select()
    document.execCommand('copy')
    document.body.removeChild(textArea)
    ElMessage.success('内容已复制到剪贴板！')
  }
}

const nativeShare = async () => {
  if (navigator.share) {
    await navigator.share({
      title: props.shareTitle,
      text: props.shareText,
      url: props.shareUrl
    })
  }
}

const shareToWeibo = () => {
  const url = `https://service.weibo.com/share/share.php?url=${encodeURIComponent(props.shareUrl)}&title=${encodeURIComponent(props.shareText)}`
  openShareWindow(url)
}

const shareToQQ = () => {
  const url = `https://connect.qq.com/widget/shareqq/index.html?url=${encodeURIComponent(props.shareUrl)}&title=${encodeURIComponent(props.shareText)}&summary=${encodeURIComponent(props.shareTitle)}`
  openShareWindow(url)
}

const shareToWechat = () => {
  // 微信分享通常需要通过二维码或复制链接
  copyToClipboard()
  ElMessage.info('链接已复制，请在微信中粘贴分享')
}

const openShareWindow = (url) => {
  const width = 600
  const height = 400
  const left = (window.screen.width - width) / 2
  const top = (window.screen.height - height) / 2
  
  window.open(
    url,
    'share',
    `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`
  )
}
</script>

<style scoped>
.share-button {
  display: inline-block;
}

:deep(.el-dropdown-menu__item) {
  display: flex;
  align-items: center;
  gap: 8px;
}

:deep(.el-dropdown-menu__item .el-icon) {
  margin-right: 0;
}
</style>