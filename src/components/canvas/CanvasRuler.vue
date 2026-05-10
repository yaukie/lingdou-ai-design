<template>
  <!-- 水平标尺：顶部 -->
  <div
      class="canvas-ruler ruler-h"
      :style="{
      '--ruler-size': `${rulerSize}px`,
      height: `${rulerSize}px`,
    }"
  >
    <!-- 大刻度（500px间隔） -->
    <div
        class="ruler-tick tick-mega tick-h"
        v-for="i in megaHScaleList"
        :key="'h-mega-' + i"
        :style="{ left: (i * 500 * scaleRatio) + 'px' }"
    >
      <span class="tick-text">{{ i * 500 }}</span>
    </div>

    <!-- 主刻度（100px间隔） -->
    <div
        class="ruler-tick tick-main tick-h"
        v-for="i in mainHScaleList"
        :key="'h-main-' + i"
        :style="{ left: (i * 100 * scaleRatio) + 'px' }"
    >
      <span class="tick-text" v-if="i % 5 !== 0">{{ i * 100 }}</span>
    </div>

    <!-- 子刻度（10px间隔，缩放≥50%才显示，避免拥挤） -->
    <div
        v-if="canvasScale >= 50"
        class="ruler-tick tick-sub tick-h"
        v-for="i in subHScaleList"
        :key="'h-sub-' + i"
        :style="{ left: (i * 10 * scaleRatio) + 'px' }"
    ></div>

    <!-- 鼠标定位光标 -->
    <div
        v-if="isCursorShow"
        class="ruler-cursor cursor-h"
        :style="{ top: '0', left: cursorX + 'px' }"
    ></div>
  </div>

  <!-- 垂直标尺：左侧 -->
  <div
      class="canvas-ruler ruler-v"
      :style="{
      '--ruler-size': `${rulerSize}px`,
      width: `${rulerSize}px`,
    }"
  >
    <!-- 大刻度（500px间隔） -->
    <div
        class="ruler-tick tick-mega tick-v"
        v-for="i in megaVScaleList"
        :key="'v-mega-' + i"
        :style="{ top: (i * 500 * scaleRatio) + 'px' }"
    >
      <span class="tick-text">{{ i * 500 }}</span>
    </div>

    <!-- 主刻度（100px间隔） -->
    <div
        class="ruler-tick tick-main tick-v"
        v-for="i in mainVScaleList"
        :key="'v-main-' + i"
        :style="{ top: (i * 100 * scaleRatio) + 'px' }"
    >
      <span class="tick-text" v-if="i % 5 !== 0">{{ i * 100 }}</span>
    </div>

    <!-- 子刻度（10px间隔，缩放≥50%才显示） -->
    <div
        v-if="canvasScale >= 50"
        class="ruler-tick tick-sub tick-v"
        v-for="i in subVScaleList"
        :key="'v-sub-' + i"
        :style="{ top: (i * 10 * scaleRatio) + 'px' }"
    ></div>

    <!-- 鼠标定位光标 -->
    <div
        v-if="isCursorShow"
        class="ruler-cursor cursor-v"
        :style="{ left: '0', top: cursorY + 'px' }"
    ></div>
  </div>
</template>

<script setup>
import { computed, defineProps } from 'vue'
import './CanvasRuler.scss'

// 接收父组件传递的Props，强化类型校验和边界值
const props = defineProps({
  // 标尺尺寸（默认28px，范围8-60px）
  rulerSize: {
    type: Number,
    default: 28,
    validator: (val) => val >= 8 && val <= 60
  },
  // 标尺光标坐标（必填，包含原始坐标和校准后坐标）
  rulerCursor: {
    type: Object,
    required: true,
    validator: (val) => {
      return val.pos && typeof val.pos.x === 'number' && typeof val.pos.y === 'number'
    }
  },
  // 画布缩放比例（百分比，默认100，范围10-500）
  canvasScale: {
    type: Number,
    default: 100,
    validator: (val) => val >= 10 && val <= 500
  },
  // 画布容器偏移量（用于光标坐标校准）
  rulerOffset: {
    type: Object,
    default: () => ({ x: 0, y: 0 }),
    validator: (val) => typeof val.x === 'number' && typeof val.y === 'number'
  },
  // 画布实际尺寸（必填，用于计算最大刻度）
  canvasSize: {
    type: Object,
    required: true,
    validator: (val) => {
      return val.width > 0 && val.height > 0 && typeof val.width === 'number' && typeof val.height === 'number'
    }
  }
})

// 1. 处理缩放比例（边界限制：0.1~5倍）
const scaleRatio = computed(() => {
  const ratio = props.canvasScale / 100
  return Math.max(0.1, Math.min(5, ratio)) // 限制缩放范围
})

// 2. 计算标尺偏移量
const rulerOffsetX = computed(() => props.rulerOffset.x || 0)
const rulerOffsetY = computed(() => props.rulerOffset.y || 0)

// 3. 计算最大刻度值（基于画布可视尺寸，预留20%冗余）
const maxHValue = computed(() => Math.ceil(props.canvasSize.width * 1.2))
const maxVValue = computed(() => Math.ceil(props.canvasSize.height * 1.2))

// 4. 生成不同层级的刻度列表
// 大刻度（500px间隔）
const megaHScaleList = computed(() => Array.from({ length: Math.ceil(maxHValue.value / 500) }, (_, i) => i + 1))
const megaVScaleList = computed(() => Array.from({ length: Math.ceil(maxVValue.value / 500) }, (_, i) => i + 1))

// 主刻度（100px间隔）
const mainHScaleList = computed(() => Array.from({ length: Math.ceil(maxHValue.value / 100) }, (_, i) => i + 1))
const mainVScaleList = computed(() => Array.from({ length: Math.ceil(maxVValue.value / 100) }, (_, i) => i + 1))

// 子刻度（10px间隔）
const subHScaleList = computed(() => Array.from({ length: Math.ceil(maxHValue.value / 10) }, (_, i) => i + 1))
const subVScaleList = computed(() => Array.from({ length: Math.ceil(maxVValue.value / 10) }, (_, i) => i + 1))

// 5. 校准光标坐标（解决偏移和缩放问题）
const cursorX = computed(() => {
  return (props.rulerCursor.pos.x - rulerOffsetX.value) * scaleRatio.value
})
const cursorY = computed(() => {
  return (props.rulerCursor.pos.y - rulerOffsetY.value) * scaleRatio.value
})

// 6. 精准判断光标是否显示（在标尺可视区域内）
const isCursorShow = computed(() => {
  const { x, y } = props.rulerCursor.pos
  // 光标需在画布区域内，且坐标有效
  const isXValid = x > rulerOffsetX.value && x < (rulerOffsetX.value + props.canvasSize.width)
  const isYValid = y > rulerOffsetY.value && y < (rulerOffsetY.value + props.canvasSize.height)
  const isPosValid = x >= 0 && y >= 0

  return isPosValid && isXValid && isYValid
})
</script>
