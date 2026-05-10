<template>
  <div class="panel-container">
    <div class="panel-title">模板中心</div>
    <!-- 搜索框：绑定子组件本地响应式变量，解决props直接修改报错 -->
    <input
        type="text"
        class="panel-search"
        placeholder="搜索模板（如立夏/促销）"
        v-model="localSearch"
        @input="handleSearchChange"
        @keydown.enter="handleSearchChange"
    />
    <!-- 标签栏：原有逻辑不变，保持交互一致 -->
    <div class="panel-tabs">
      <div
          class="tab-item"
          :class="{ active: templateTab === 'all' }"
          @click="$emit('change-template-tab', 'all')"
      >
        全部
      </div>
      <div
          class="tab-item"
          :class="{ active: templateTab === 'free' }"
          @click="$emit('change-template-tab', 'free')"
      >
        免费
      </div>
      <div
          class="tab-item"
          :class="{ active: templateTab === 'vip' }"
          @click="$emit('change-template-tab', 'vip')"
      >
        VIP
      </div>
    </div>
    <!-- 模板列表：原有结构不变，取值正常 -->
    <div class="panel-content">
      <!-- 空状态：适配无模板场景 -->
      <div class="empty-state" v-if="filteredTemplates.length === 0">
        <div class="empty-icon">📁</div>
        <div class="empty-text">暂无匹配模板，换个关键词试试~</div>
      </div>
      <!-- 模板卡片：修复class语法错误 + 逻辑不变 -->
      <div
          class="card-item"
          v-for="template in filteredTemplates"
          :key="template.id"
          @click="handleLoadTemplate(template)"
          :class="{ 'vip-card': template.isVip }"
      >
        <img :src="template.thumbnail" alt="模板缩略图" class="card-img" />
        <div class="card-name">{{ template.name }}</div>
        <div class="vip-tag" v-if="template.isVip">VIP</div>
      </div>
  </div>
  </div>
</template>

<script setup>
// 显式导入所有需要的API，兼容所有Vue3版本（3.2+也可省略，显式导入更稳妥）
import { defineProps, defineEmits, ref, watch, toRefs } from 'vue'

// 1. 一次性定义所有Props，类型+默认值规范，无重复定义
const props = defineProps({
  templateSearch: {
    type: String,
    default: '' // 父组件传的搜索值
  },
  templateTab: {
    type: String,
    default: 'all' // 选中的标签：all/free/vip
  },
  filteredTemplates: {
    type: Array,
    default: () => [] // 父组件过滤后的模板列表
  }
})

// 2. 解构props并保留响应式（防止后续取值丢失响应式）
const { templateSearch, templateTab, filteredTemplates } = toRefs(props)

// 3. 定义子组件本地响应式变量：解决v-model绑props的核心问题
const localSearch = ref(templateSearch.value)

// 4. 定义向父组件触发的事件，与父组件App.vue的事件名严格一致
const emit = defineEmits([
  'filter-templates', // 通知父组件过滤模板
  'change-template-tab', // 通知父组件切换标签
  'load-template' // 通知父组件加载选中的模板
])

// 5. 核心监听：父组件的templateSearch变化时，同步更新子组件本地变量（双向同步）
// 解决「父组件修改值，子组件搜索框不更新」的问题
watch(templateSearch, (newVal) => {
  localSearch.value = newVal
}, { immediate: true, deep: false }) // 补充deep:false（字符串无需深度监听），性能优化

// 6. 搜索框输入变化：把本地值回传父组件，触发父组件过滤逻辑
const handleSearchChange = () => {
  emit('filter-templates', localSearch.value.trim()) // 优化：去除首尾空格，避免无效搜索
}

// 7. 加载模板逻辑：保留VIP判断，优化提示语+兼容无UI库场景
const handleLoadTemplate = (template) => {
  // 防重复点击（可选优化）
  if (template.isLoading) return
  // VIP模板拦截
  if (template.isVip) {
    // 优先使用项目UI库的消息提示，无则降级为原生window.$message.info
    if (window.$message) {
      window.$message.warning('该模板为VIP专属，解锁VIP即可使用～')
    } else {
      window.$message.info('该模板为VIP专属，解锁VIP即可使用～')
    }
    return
  }
  // 非VIP模板，通知父组件加载
  emit('load-template', template)
}
</script>

<style scoped lang="scss">
// 完善样式：增加VIP卡片样式、空状态优化、布局适配，无样式丢失
.panel-container {
  width: 100%;
  height: 100%;
  padding: 12px;
  box-sizing: border-box;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: #ffffff;
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: #1d2129;
  margin-bottom: 12px;
  line-height: 24px;
}

.panel-search {
  width: 100%;
  height: 32px;
  border: 1px solid #e5e6eb;
  border-radius: 4px;
  padding: 0 12px;
  box-sizing: border-box;
  font-size: 14px;
  color: #1d2129;
  margin-bottom: 12px;
  outline: none;
  transition: all 0.2s;

  &:focus {
    border-color: #FF4D29;
    box-shadow: 0 0 0 2px rgba(255,77,41,0.1);
  }

  &::placeholder {
    color: #86909C;
  }
}

.panel-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
  overflow-x: auto;
  padding-bottom: 4px;

  &::-webkit-scrollbar {
    height: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: #e5e6eb;
    border-radius: 2px;
  }
}

.tab-item {
  padding: 4px 12px;
  font-size: 14px;
  color: #86909C;
  background: #ffffff;
  border: 1px solid #e5e6eb;
  border-radius: 20px;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.2s;

  &.active {
    background: #FF4D29;
    color: #FFF;
    border-color: #FF4D29;
  }

  &:hover:not(.active) {
    background: #F7F8FA;
    color: #1d2129;
  }
}

.panel-content {
  flex: 1;
  width: 100%;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 4px;
  padding-right: 4px;
  align-items: start;

  &::-webkit-scrollbar {
    width: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: #e5e6eb;
    border-radius: 2px;
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 0;
  color: #86909c;
  grid-column: 1 / -1;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 8px;
}

.empty-text {
  font-size: 14px;
}

.card-item {
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  background-color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  height: 140px;
  
  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }
  
  &.vip-card {
    border: 1px dashed #FF4D29;
  }
  
  /* 错落有致的布局效果 */
  &:nth-child(2n) {
    margin-top: 15px;
  }
  
  &:nth-child(4n+1) {
    margin-top: 0;
  }
  
  &:nth-child(4n+3) {
    margin-top: 8px;
  }
}

.card-img {
  width: 100%;
  height: 100px;
  object-fit: cover;
  transition: all 0.2s ease;
}

.card-item:hover .card-img {
  transform: scale(1.05);
}

.card-name {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 4px 6px;
  font-size: 12px;
  color: #FFF;
  background: rgba(0,0,0,0.6);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 500;
}

.vip-tag {
  position: absolute;
  top: 6px;
  right: 6px;
  font-size: 10px;
  color: #FFF;
  background-color: #FF4D29;
  padding: 2px 6px;
  border-radius: 10px;
  z-index: 1;
}
</style>
