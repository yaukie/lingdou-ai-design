<template>
  <div class="panel-container">
    <div class="panel-title">我的作品</div>
    <!-- 我的作品列表 -->
    <div style="flex: 1; overflow-y: auto; padding-right: 4px;">
      <!-- 空状态 -->
      <div class="empty-state" v-if="myWorks.length === 0">
        <div class="empty-icon">💾</div>
        <div>暂无保存的作品</div>
        <div style="font-size: 12px; margin-top: 4px;">
          设计完成后可在顶部「保存作品」查看
        </div>
      </div>
      <!-- 作品卡片 -->
      <div class="work-card" v-for="work in myWorks" :key="work.id">
        <div class="work-name">{{ work.name }}</div>
        <div class="work-time">创建时间：{{ work.createTime }}</div>
        <div class="work-actions">
          <div class="action-btn open" @click="$emit('open-work', work)">
            打开
          </div>
          <div class="action-btn delete" @click="$emit('delete-work', work.id)">
            删除
          </div>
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
  myWorks: {
    type: Array,
    default: () => []
  }
})

// 定义触发事件
const emit = defineEmits(['open-work', 'delete-work'])
</script>
