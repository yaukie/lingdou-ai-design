<template>
  <div class="panel-container">
    <div class="panel-title">图片库</div>
    <!-- 搜索框 -->
    <input
        type="text"
        class="panel-search"
        placeholder="搜索图片标签（如风景/科技）"
        :value="imageSearch"
        @input="(e) => emit('filter-images', e.target.value)"
    />
    <!-- 本地上传按钮 -->
    <button class="panel-btn secondary" @click="triggerLocalUpload">
      上传本地图片
    </button>
    <!-- 网络图片列表 -->
    <div class="panel-content">
      <!-- 空状态 -->
      <div class="empty-state" v-if="filteredImages.length === 0">
        <div class="empty-icon">🖼️</div>
        <div>暂无匹配图片</div>
      </div>
      <!-- 网络图片卡片 -->
      <div
          class="card-item"
          v-for="img in filteredImages"
          :key="img.id"
          @click="emit('add-image-to-canvas', img.url)"
      >
        <img :src="img.url" alt="网络图片" class="card-img" />
        <div class="card-name">{{ img.tag }}</div>
      </div>
    </div>
    <!-- 隐藏的本地图片上传input（核心落地逻辑） -->
    <input
        type="file"
        ref="localUploadRef"
        accept="image/png,image/jpg,image/jpeg,image/gif"
        style="display: none"
        @change="emit('handle-local-image-upload', $event)"
    />
  </div>
</template>

<script setup>
import { defineProps, defineEmits, ref } from 'vue'
import './left-content-common.scss'

// 接收父组件Props
const props = defineProps({
  imageSearch: {
    type: String,
    default: ''
  },
  filteredImages: {
    type: Array,
    default: () => []
  }
})

// 定义触发事件
const emit = defineEmits(['filter-images', 'add-image-to-canvas', 'handle-local-image-upload'])
// 本地上传input Ref
const localUploadRef = ref(null)

// 触发本地图片选择
const triggerLocalUpload = () => {
  if (localUploadRef.value) {
    // 清空之前的选择，解决重复选同一文件不触发change的问题
    localUploadRef.value.value = ''
    localUploadRef.value.click()
  }
}
</script>
