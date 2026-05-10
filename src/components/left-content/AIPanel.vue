<template>
  <div class="panel-container">
    <div class="panel-title">AI辅助设计</div>
    <!-- AI提示词输入 -->
    <textarea
        class="panel-input textarea"
        placeholder="输入AI提示词（如：阿里橙主题电商促销海报，含标题/副标题）"
        v-model="aiPrompt.value"
    ></textarea>
    <!-- AI功能按钮组 -->
    <div class="btn-group">
      <button
          class="panel-btn primary"
          :disabled="!aiPrompt"
          @click="handleAIAction('text')"
      >
        生成文字
      </button>
      <button
          class="panel-btn primary"
          :disabled="!aiPrompt"
          @click="handleAIAction('image')"
      >
        生成图片
      </button>
    </div>
    <button
        class="panel-btn secondary"
        :disabled="!aiPrompt"
        @click="handleAIAction('layout')"
    >
      AI自动排版
    </button>
  </div>
</template>

<script setup>
import { defineProps, defineEmits, ref, watch } from 'vue'
import './left-content-common.scss'

// 接收父组件Props
const props = defineProps({
  aiPrompt: {
    type: String,
    default: ''
  }
})

// 定义触发事件
const emit = defineEmits(['ai-generate-text', 'ai-generate-image', 'ai-layout'])

// 局部状态：同步搜索值（避免直接修改props）
const aiPrompt = ref(props.aiPrompt)

// 监听props.aiPrompt变化，更新本地状态
watch(() => props.aiPrompt, (newValue) => {
  aiPrompt.value = newValue
})

// 处理AI操作：根据类型触发对应事件
const handleAIAction = (type) => {
  if (!aiPrompt.value) {
    alert('请输入AI提示词！')
    return
  }
  switch (type) {
    case 'text':
      emit('ai-generate-text')
      break
    case 'image':
      emit('ai-generate-image')
      break
    case 'layout':
      emit('ai-layout')
      break
  }
}
</script>
