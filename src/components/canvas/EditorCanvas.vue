<template>
  <div class="editor-canvas-wrapper" ref="canvasWrapperRef">
    <CanvasRuler
        :rulerSize="28"
        :rulerCursor="rulerCursor"
        :canvasScale="canvasScale"
        :rulerOffset="{ x: canvasOffset.x, y: canvasOffset.y }"
        :canvasSize="{ width: canvasWidth, height: canvasHeight }"
    />

    <div class="canvas-center-container" ref="canvasContainerRef"
         @mousemove="handleMouseMove"
         @mouseleave="handleMouseLeave"
         @contextmenu="handleContextMenu"
         @click="$emit('hide-context-menu')"
         @wheel="handleWheel"
    >
      <canvas ref="canvasRef"></canvas>

      <CanvasOperationBar
          :active-object="activeObject"
          :canvas-scale="canvasScale"
          :canvas-viewport="canvasViewport"
          :canvas-container="canvasContainerRef"
          @bring-to-front-by-active="$emit('bring-to-front-by-active')"
          @bring-forward-by-active="$emit('bring-forward-by-active')"
          @send-backwards-by-active="$emit('send-backwards-by-active')"
          @send-to-back-by-active="$emit('send-to-back-by-active')"
          @delete-by-active="$emit('delete-by-active')"
          v-if="!!activeObject"
      />

      <CanvasContextMenu
          :contextMenu="contextMenu"
          @hide-context-menu="$emit('hide-context-menu')"
          @handle-context-menu="$emit('handle-context-menu')"
      />
    </div>
  </div>
</template>

<script setup>
import {
  defineProps, defineEmits, ref, watch, nextTick, unref,
  onUnmounted, reactive, onMounted
} from 'vue'
import CanvasRuler from './CanvasRuler.vue'
import CanvasOperationBar from './CanvasOperationBar.vue'
import CanvasContextMenu from './CanvasContextMenu.vue'
import './EditorCanvas.scss'

// ---------------- 改动1：强化Props校验，增加空值兜底 ----------------
const props = defineProps({
  canvas: {
    type: Object,
    default: null,
    // 校验Fabric实例的核心属性，避免传入无效对象
    validator: (val) => val === null || (val && typeof val.on === 'function' && typeof val.off === 'function')
  },
  activeObject: {
    type: Object,
    default: null,
    validator: (val) => val === null || (val && typeof val.set === 'function')
  },
  canvasScale: {
    type: Number,
    default: 100,
    validator: (val) => !isNaN(val) && val > 0 && val <= 500
  },
  rulerCursor: {
    type: Object,
    default: () => ({ pos: { x: -1, y: -1 }, coord: { x: 0, y: 0 } }),
    required: true
  },
  contextMenu: {
    type: Object,
    default: () => ({ visible: false, x: 0, y: 0, targetObj: null }),
    required: true
  },
  canvasSize: {
    type: Object,
    default: () => ({ width: 800, height: 600 }),
    required: true,
    validator: (val) => val.width > 0 && val.height > 0
  },
  isCanvasInited: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update-ruler-cursor',
  'clear-ruler-cursor',
  'show-context-menu',
  'hide-context-menu',
  'handle-context-menu',
  'bring-to-front-by-active',
  'bring-forward-by-active',
  'send-backwards-by-active',
  'send-to-back-by-active',
  'delete-by-active',
  'update-canvas-scale',
  'update-active-object' // 新增：同步选中元素
])

// 核心状态
const canvasWrapperRef = ref(null)
const canvasContainerRef = ref(null)
const canvasRef = ref(null)
const canvasScale = ref(props.canvasScale)
const canvasWidth = ref(props.canvasSize.width)
const canvasHeight = ref(props.canvasSize.height)
const canvasOffset = reactive({ x: 0, y: 0 })
const canvasViewport = ref({ x: 0, y: 0 })
const rulerCursor = reactive({
  pos: { ...props.rulerCursor.pos },
  coord: { ...props.rulerCursor.coord }
})

// 组件状态
let isComponentDestroyed = false

// 防抖标识
let isTransforming = false
// 定时器标识（统一管理，方便卸载清理）
let leaveTimer = null

// ---------------- 改动2：鼠标移动事件 - 全链路try/catch + 空值校验 ----------------
const handleMouseMove = (e) => {
  // 检查组件是否已销毁
  if (isComponentDestroyed) {
    return;
  }
  
  // 第一层防护：空值直接返回
  if (!e || !e.target || !props.canvas || !canvasContainerRef.value) return

  // 关键：只有画布初始化完成，才触发父组件事件
  if (!props.isCanvasInited) {
    // 安全检查：确保emit方法存在
    if (typeof emit === 'function') {
      emit('clear-ruler-cursor'); // 未初始化时清空光标
    }
    return;
  }

  // 校验事件对象合法性
  if (!e || !e.clientX || !e.clientY) return;

  try {
    const container = unref(canvasContainerRef)
    const rect = container.getBoundingClientRect()
    // 第二层防护：避免rect属性异常
    if (!rect || isNaN(rect.left) || isNaN(rect.top)) return

    const canvasX = e.clientX - rect.left - canvasOffset.x
    const canvasY = e.clientY - rect.top - canvasOffset.y

    emit('update-ruler-cursor', {
      pos: { x: canvasX, y: canvasY },
      coord: {
        x: Math.round(canvasX / (canvasScale.value / 100)),
        y: Math.round(canvasY / (canvasScale.value / 100))
      }
    })

    // 第三层防护：访问viewportTransform前先校验
    if (props.canvas.viewportTransform && Array.isArray(props.canvas.viewportTransform)) {
      canvasViewport.value = {
        x: Number.isFinite(props.canvas.viewportTransform[4]) ? props.canvas.viewportTransform[4] : 0,
        y: Number.isFinite(props.canvas.viewportTransform[5]) ? props.canvas.viewportTransform[5] : 0
      }
    }
  } catch (err) {
    // 捕获异常，避免扩散到Vue组件更新流程
    console.warn('鼠标移动事件异常（已拦截，不影响组件）:', err)
  }
}

// ---------------- 改动3：滚轮缩放事件 - 增加空值+异常防护 ----------------
const handleWheel = (e) => {
  if (!props.canvas) return
  e.preventDefault()

  try {
    const delta = e.deltaY > 0 ? -5 : 5
    const newScale = Math.max(10, Math.min(500, canvasScale.value + delta))
    canvasScale.value = newScale
    emit('update-canvas-scale', newScale)
  } catch (err) {
    console.warn('滚轮缩放事件异常（已拦截）:', err)
  }
}

// ---------------- 改动4：鼠标离开事件 - 统一定时器管理 ----------------
const handleMouseLeave = () => {
  clearTimeout(leaveTimer) // 先清理旧定时器，避免重复触发
  leaveTimer = setTimeout(() => {
    try {
      if (props.isCanvasInited) {
        emit('clear-ruler-cursor');
      }
      canvasViewport.value = { x: 0, y: 0 }
      canvasOffset.x = 0
      canvasOffset.y = 0
    } catch (err) {
      console.warn('鼠标离开事件异常（已拦截）:', err)
    }
  }, 10)
}

// ---------------- 改动5：右键菜单事件 - 强化空值防护 ----------------
const handleContextMenu = (e) => {
  if (!e || !props.canvas) return
  e.preventDefault()
  e.stopPropagation()

  try {
    emit('show-context-menu', e)
  } catch (err) {
    console.warn('右键菜单事件异常（已拦截）:', err)
  }
}

// ---------------- 改动6：监听Fabric画布 - 防重复绑定 + post执行 ----------------
watch(
    () => props.canvas,
    async (newCanvas) => {
      // 异步等待DOM更新完成（核心：避免组件更新时同步操作Fabric）
      await nextTick()
      if (!newCanvas) return

      try {
        // 关键：绑定事件前先移除旧监听，避免重复绑定导致多次执行
        newCanvas.off('object:moving')
        newCanvas.off('selection:updated')
        newCanvas.off('object:modified')

        // Fabric交互配置
        newCanvas.selection = true
        newCanvas.perPixelTargetFind = true
        newCanvas.targetFindTolerance = 2
        newCanvas.hoverCursor = 'move'
        newCanvas.defaultCursor = 'default'

        // 元素移动事件
        newCanvas.on('object:moving', (e) => {
          if (isTransforming || !e.target) return
          isTransforming = true

          try {
            const obj = e.target
            // 空值校验：避免访问obj的无效属性
            if (!obj) return

            // 获取画布的实际尺寸
            const canvasWidth = newCanvas.width || 800
            const canvasHeight = newCanvas.height || 600
            
            // 获取元素的实际缩放尺寸
            const scaledWidth = obj.getScaledWidth() || 0
            const scaledHeight = obj.getScaledHeight() || 0
            
            // 计算元素边界
            const elementLeft = obj.left - scaledWidth / 2
            const elementTop = obj.top - scaledHeight / 2
            const elementRight = obj.left + scaledWidth / 2
            const elementBottom = obj.top + scaledHeight / 2
            
            // 计算新的位置，确保元素完全在画布内
            let newLeft = obj.left
            let newTop = obj.top
            
            // 左边缘对齐
            if (elementLeft < 0) {
              newLeft = scaledWidth / 2
            }
            // 右边缘对齐
            else if (elementRight > canvasWidth) {
              newLeft = canvasWidth - scaledWidth / 2
            }
            
            // 上边缘对齐
            if (elementTop < 0) {
              newTop = scaledHeight / 2
            }
            // 下边缘对齐
            else if (elementBottom > canvasHeight) {
              newTop = canvasHeight - scaledHeight / 2
            }
            
            // 应用新位置
            if (newLeft !== obj.left || newTop !== obj.top) {
              obj.set({
                left: newLeft,
                top: newTop
              })
              // 重新计算元素坐标，确保拖拽时位置准确
              obj.setCoords()
            }

            if (newCanvas.viewportTransform && Array.isArray(newCanvas.viewportTransform)) {
              canvasViewport.value = {
                x: Number.isFinite(newCanvas.viewportTransform[4]) ? newCanvas.viewportTransform[4] : 0,
                y: Number.isFinite(newCanvas.viewportTransform[5]) ? newCanvas.viewportTransform[5] : 0
              }
            }
          } catch (err) {
            console.warn('元素移动事件异常（已拦截）:', err)
          } finally {
            // 无论是否出错，都重置防抖标识
            isTransforming = false
          }
        })

        // 选中更新事件
        newCanvas.on('selection:updated', (e) => {
          try {
            const activeObj = e?.selected?.[0] || null // 可选链防护
            emit('update-active-object', activeObj)
          } catch (err) {
            console.warn('选中更新事件异常（已拦截）:', err)
          }
        })

        // 元素修改事件
        newCanvas.on('object:modified', () => {
          try {
            newCanvas.renderAll()
          } catch (err) {
            console.warn('元素修改事件异常（已拦截）:', err)
          }
        })
      } catch (err) {
        console.warn('Fabric事件绑定异常（已拦截）:', err)
      }
    },
    {
      immediate: true,
      deep: true,
      flush: 'post' // 关键：DOM更新后执行，避免组件更新时触发异常
    }
)

// ---------------- 改动7：监听画布缩放 - post执行 + 空值防护 ----------------
watch(
    () => props.canvasScale,
    async (newScale) => {
      await nextTick()
      if (!props.canvas) return

      try {
        canvasScale.value = newScale
        const scaleRatio = newScale / 100
        // 空值防护：避免viewportTransform为null/undefined
        const vpt = props.canvas.viewportTransform || [1, 0, 0, 1, 0, 0]
        props.canvas.viewportTransform = [scaleRatio, 0, 0, scaleRatio, vpt[4], vpt[5]]

        canvasViewport.value = {
          x: Number.isFinite(vpt[4]) ? vpt[4] : 0,
          y: Number.isFinite(vpt[5]) ? vpt[5] : 0
        }
        canvasOffset.x = canvasViewport.value.x
        canvasOffset.y = canvasViewport.value.y

        props.canvas.renderAll()
      } catch (err) {
        console.warn('画布缩放监听异常（已拦截）:', err)
      }
    },
    { immediate: true, flush: 'post' } // post执行，避免组件更新冲突
)

// ---------------- 改动8：监听画布尺寸 - 空值防护 + post执行 ----------------
watch(
    () => props.canvasSize,
    async (newSize) => {
      await nextTick()
      try {
        if (newSize && newSize.width > 0 && newSize.height > 0) {
          canvasWidth.value = newSize.width
          canvasHeight.value = newSize.height
        }
        if (props.canvas && props.canvas.viewportTransform) {
          canvasViewport.value = {
            x: Number.isFinite(props.canvas.viewportTransform[4]) ? props.canvas.viewportTransform[4] : 0,
            y: Number.isFinite(props.canvas.viewportTransform[5]) ? props.canvas.viewportTransform[5] : 0
          }
          canvasOffset.x = canvasViewport.value.x
          canvasOffset.y = canvasViewport.value.y
        }
      } catch (err) {
        console.warn('画布尺寸监听异常（已拦截）:', err)
      }
    },
    { immediate: true, deep: true, flush: 'post' }
)

// ---------------- 改动9：监听activeObject - 空值防护 + 可选链 ----------------
watch(
    () => props.activeObject,
    async (newActiveObj) => {
      await nextTick()
      try {
        if (!newActiveObj) return
        // 可选链防护：避免访问不存在的属性
        newActiveObj.selectable = true
        newActiveObj.evented = true

        if (newActiveObj.type === 'text' || newActiveObj.type === 'i-text') {
          newActiveObj.editable = true
          newActiveObj.hasControls = true
          newActiveObj.hasBorders = true
        }
      } catch (err) {
        console.warn('激活对象监听异常（已拦截）:', err)
      }
    },
    { immediate: true, deep: true, flush: 'post' }
)

// ---------------- 改动10：生命周期 - 彻底清理资源 ----------------
onMounted(() => {
  nextTick(() => {
    try {
      const container = unref(canvasContainerRef)
      if (container) {
        const rect = container.getBoundingClientRect()
        canvasOffset.x = rect.left || 0
        canvasOffset.y = rect.top || 0
      }
    } catch (err) {
      console.warn('挂载阶段初始化异常（已拦截）:', err)
    }
  })
})

onUnmounted(() => {
  // 设置组件销毁标志
  isComponentDestroyed = true
  
  // 清理定时器
  clearTimeout(leaveTimer)
  // 清理Fabric事件监听（关键：避免卸载后触发事件）
  if (props.canvas) {
    props.canvas.off('object:moving')
    props.canvas.off('selection:updated')
    props.canvas.off('object:modified')
  }
  // 重置状态，避免内存泄漏
  canvasOffset.x = 0
  canvasOffset.y = 0
  canvasViewport.value = { x: 0, y: 0 }
  isTransforming = false
})

// 暴露Ref
defineExpose({
  canvasRef,
  get canvasContainer() {
    return unref(canvasContainerRef)
  },
  canvasViewport,
  canvasOffset
})
</script>

<style scoped>
.editor-canvas-wrapper {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

.canvas-center-container {
  width: 100%;
  height: 100%;
  position: relative;
  cursor: default;
  &:hover {
    cursor: move;
  }
}

canvas {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
}
</style>
