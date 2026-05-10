<template>
  <!-- 元素操作栏：仅选中元素时显示 -->
  <div
      v-if="activeObject"
      class="canvas-operation-bar"
      :style="{
      left: barLeft + 'px',
      top: barTop + 'px',
      zIndex: 20
    }"
      @mouseenter="isHover = true"
      @mouseleave="isHover = false"
  >
    <!-- 置顶 -->
    <div class="op-btn" @click="emit('bring-to-front-by-active')" title="置顶">
      ⬆️
    </div>
    <!-- 上移一层 -->
    <div class="op-btn" @click="emit('bring-forward-by-active')" title="上移一层">
      ▲
    </div>
    <!-- 下移一层 -->
    <div class="op-btn" @click="emit('send-backwards-by-active')" title="下移一层">
      ▼
    </div>
    <!-- 置底 -->
    <div class="op-btn" @click="emit('send-to-back-by-active')" title="置底">
      ⬇️
    </div>
    <!-- 分割线 -->
    <div class="op-divider"></div>
    <!-- 删除 -->
    <div class="op-btn delete" @click="emit('delete-by-active')" title="删除">
      ✕
    </div>
  </div>
</template>

<script setup>
import { computed, defineProps, defineEmits, ref, watch } from 'vue'
// 引入对应样式
import './CanvasOperationBar.scss'

// 接收App.vue传递的Props
const props = defineProps({
  // 选中的画布元素（Fabric对象）
  activeObject: {
    type: Object,
    default: null
  },
  // 画布缩放比例（百分比）
  canvasScale: {
    type: Number,
    default: 100
  },
  // 画布容器视口偏移（用于坐标校准）
  canvasViewport: {
    type: Object,
    default: () => ({ x: 0, y: 0 }),
    required: true
  },
  // 画布容器DOM（用于边界判断）
  canvasContainer: {
    type: Object,
    default: null
  }
})

// 定义向App.vue触发的事件（与App.vue回调完全匹配）
const emit = defineEmits([
  'bring-to-front-by-active',
  'bring-forward-by-active',
  'send-backwards-by-active',
  'send-to-back-by-active',
  'delete-by-active'
])

// 局部状态
const isHover = ref(false) // 操作栏hover状态
const barLeft = ref(0)    // 操作栏左坐标
const barTop = ref(0)     // 操作栏上坐标

// 计算缩放比例
const scaleRatio = computed(() => props.canvasScale / 100)

// ========== 核心调整：将函数定义移到watch之前 ==========
// 计算操作栏位置（核心：跟随元素居中，向上偏移40px）
const calcBarPosition = (obj) => {
  // 增强容错：提前校验所有依赖项
  if (!obj || !props.canvasViewport || !props.canvasContainer) return

  const { x: viewX, y: viewY } = props.canvasViewport
  // 元素画布坐标转页面坐标（适配缩放+偏移）
  const objX = viewX + obj.left * scaleRatio.value
  const objY = viewY + obj.top * scaleRatio.value
  const objWidth = obj.width * scaleRatio.value

  // 操作栏居中（元素水平中点 - 操作栏宽度/2）
  let left = objX + objWidth / 2 - 80 // 80=操作栏默认宽度/2
  let top = objY - 40 // 向上偏移40px，避免遮挡元素

  // 边界判断：防止操作栏超出画布容器
  const containerWidth = props.canvasContainer.clientWidth
  // 左侧最小间距20px
  if (left < 20) left = 20
  // 右侧最大边界（容器宽度 - 操作栏宽度(100px) - 预留10px）
  if (left > containerWidth - 100) left = containerWidth - 100
  // 顶部最小间距20px
  if (top < 20) top = 20

  barLeft.value = left
  barTop.value = top
}

// 监听选中元素变化，实时计算操作栏位置
watch(
    () => props.activeObject,
    (newObj) => {
      if (newObj && props.canvasContainer) {
        calcBarPosition(newObj)
      }
    },
    { deep: true, immediate: true }
)

// 监听画布缩放，重新计算位置
watch(
    () => props.canvasScale,
    () => {
      if (props.activeObject) {
        calcBarPosition(props.activeObject)
      }
    }
)
</script>
