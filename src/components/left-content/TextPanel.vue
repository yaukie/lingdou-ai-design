<template>
  <div class="panel-container">
    <div class="panel-title">文字工具</div>
    <!-- 基础文字添加按钮 -->
    <button class="panel-btn primary" @click="$emit('add-normal-text')">
      添加基础文字
    </button>
    <!-- 艺术字体标题 -->
    <div style="font-size: 14px; color: $text; margin: 12px 0 8px;">艺术字体</div>
    <!-- 艺术字体列表 -->
    <div class="panel-content">
      <div
          class="card-item"
          v-for="font in artFonts"
          :key="font.id"
          @click="$emit('add-art-text', font)"
          style="aspect-ratio: unset; height: 60px; padding: 8px;"
      >
        <div
            style="font-size: 16px; font-weight: bold;"
            :style="{
            fontFamily: font.fontFamily,
            color: font.color,
            fontWeight: font.fontWeight,
            fontStyle: font.fontStyle
          }"
        >
          {{ font.previewText }}
        </div>
        <div style="font-size: 12px; color: $text-light; margin-top: 4px;">
          {{ font.name }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'
import './left-content-common.scss'

// 接收父组件Props
const props = defineProps({
  artFonts: {
    type: Array,
    default: () => []
  }
})

// 定义触发事件
const emit = defineEmits(['add-normal-text', 'add-art-text'])
</script>
