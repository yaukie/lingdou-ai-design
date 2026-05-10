<template>
  <div class="panel-container">
    <div class="panel-title">画布背景</div>
    <!-- 图片背景标题 -->
    <div style="font-size: 14px; color: $text; margin: 0 0 8px;">图片背景</div>
    <!-- 图片背景列表 -->
    <div class="panel-content" style="margin-bottom: 12px; grid-template-columns: repeat(3, 1fr);">
      <div
          class="card-item"
          v-for="bg in backgrounds"
          :key="bg.id"
          @click="emit('set-canvas-background', bg.url)"
          style="aspect-ratio: 4 / 3;"
      >
        <img :src="bg.url" alt="背景图片" class="card-img" />
      </div>
    </div>
    <!-- 纯色背景 -->
    <div style="font-size: 14px; color: $text; margin: 0 0 8px;">纯色背景</div>
    <input
        type="text"
        class="panel-input"
        placeholder="输入色值（如#FF4D29/red）"
        v-model="colorValue"
        @keyup.enter="handleSetColorBg"
    />
    <!-- 快速颜色按钮 -->
    <div class="btn-group">
      <button class="panel-btn secondary" style="background: #FF4D29; color: #FFF;" @click="setColor('#FF4D29')">
        阿里橙
      </button>
      <button class="panel-btn secondary" style="background: #FFF; border:1px solid #E5E6EB;" @click="setColor('#FFFFFF')">
        白色
      </button>
      <button class="panel-btn secondary" style="background: #F7F8FA; color: #1D2129;" @click="setColor('#F7F8FA')">
        浅灰
      </button>
    </div>
    <!-- 确认设置纯色背景按钮 -->
    <button class="panel-btn primary" @click="handleSetColorBg">
      设置纯色背景
    </button>
  </div>
</template>

<script setup>
import { defineProps, defineEmits, ref } from 'vue'
import './left-content-common.scss'

// 接收父组件Props
const props = defineProps({
  backgrounds: {
    type: Array,
    default: () => []
  }
})

// 定义触发事件
const emit = defineEmits(['set-canvas-background'])

// 局部状态：颜色值
const colorValue = ref('')

// 快速设置颜色值
const setColor = (color) => {
  colorValue.value = color
}

// 设置纯色背景：校验色值非空
const handleSetColorBg = () => {
  if (!colorValue.value) {
    alert('请输入有效的颜色值！')
    return
  }
  emit('set-canvas-background', colorValue.value)
}
</script>
