<template>
  <div class="panel-container">
    <div class="panel-title">素材库</div>
    <!-- 素材标签栏 -->
    <div class="panel-tabs">
      <div
          class="tab-item"
          :class="{ active: materialTab === 'arrow' }"
          @click="emit('change-material-tab', 'arrow')"
      >
        箭头
      </div>
      <div
          class="tab-item"
          :class="{ active: materialTab === 'sticker' }"
          @click="emit('change-material-tab', 'sticker')"
      >
        贴纸
      </div>
      <div
          class="tab-item"
          :class="{ active: materialTab === 'illustration' }"
          @click="emit('change-material-tab', 'illustration')"
      >
        插画
      </div>
    </div>
    <!-- 素材列表 -->
    <div class="panel-content">
      <!-- 空状态 -->
      <div class="empty-state" v-if="currentMaterials.length === 0">
        <div class="empty-icon">🎨</div>
        <div>暂无该类素材</div>
      </div>
      <!-- 素材卡片 -->
      <div
          class="card-item"
          v-for="material in currentMaterials"
          :key="material.id"
          @click="emit('add-material', material)"
      >
        <img :src="material.thumbnail" alt="素材缩略图" class="card-img" />
        <div class="card-name">{{ material.name }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'
import './left-content-common.scss'

// 接收父组件Props
const props = defineProps({
  materialTab: {
    type: String,
    default: 'arrow'
  },
  currentMaterials: {
    type: Array,
    default: () => []
  }
})

// 定义触发事件
const emit = defineEmits(['change-material-tab', 'add-material'])
</script>
