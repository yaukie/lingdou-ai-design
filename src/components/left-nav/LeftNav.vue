<template>
  <aside class="left-nav">
    <div
        class="nav-item"
        :class="{ active: activeTab === 'template' }"
        @click="$emit('update:active-left-tab', 'template')"
    >
      <i class="nav-icon">📁</i>
      <span class="nav-text">模板</span>
    </div>
    <div
        class="nav-item"
        :class="{ active: activeTab === 'text' }"
        @click="$emit('update:active-left-tab', 'text')"
    >
      <i class="nav-icon">✏️</i>
      <span class="nav-text">文字</span>
    </div>
    <div
        class="nav-item"
        :class="{ active: activeTab === 'element' }"
        @click="$emit('update:active-left-tab', 'element')"
    >
      <i class="nav-icon">⭐</i>
      <span class="nav-text">元素</span>
    </div>
    <div
        class="nav-item"
        :class="{ active: activeTab === 'material' }"
        @click="$emit('update:active-left-tab', 'material')"
    >
      <i class="nav-icon">🎨</i>
      <span class="nav-text">素材</span>
    </div>
    <div
        class="nav-item"
        :class="{ active: activeTab === 'image' }"
        @click="$emit('update:active-left-tab', 'image')"
    >
      <i class="nav-icon">🖼️</i>
      <span class="nav-text">图片</span>
    </div>
    <div
        class="nav-item"
        :class="{ active: activeTab === 'background' }"
        @click="$emit('update:active-left-tab', 'background')"
    >
      <i class="nav-icon">🖌️</i>
      <span class="nav-text">背景</span>
    </div>
    <div
        class="nav-item"
        :class="{ active: activeTab === 'tool' }"
        @click="$emit('update:active-left-tab', 'tool')"
    >
      <i class="nav-icon">🔧</i>
      <span class="nav-text">工具</span>
    </div>
    <div
        class="nav-item"
        :class="{ active: activeTab === 'ai' }"
        @click="$emit('update:active-left-tab', 'ai')"
    >
      <i class="nav-icon">🤖</i>
      <span class="nav-text">AI</span>
    </div>
    <div
        class="nav-item"
        :class="{ active: activeTab === 'mine' }"
        @click="$emit('update:active-left-tab', 'mine')"
    >
      <i class="nav-icon">👤</i>
      <span class="nav-text">我的</span>
    </div>
  </aside>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'
const props = defineProps({
  activeTab: {
    type: String,
    required: true,
    default: 'template'
  }
})

const emit = defineEmits(['update:active-left-tab'])

</script>

<style lang="scss" scoped>
@import './LeftNav.scss';
</style>
