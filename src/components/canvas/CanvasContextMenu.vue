<template>
  <!-- 右键菜单：仅visible为true时显示 -->
  <div
      v-if="contextMenu.visible"
      class="canvas-contextmenu"
      :style="{
      left: menuLeft + 'px',
      top: menuTop + 'px',
      zIndex: 500
    }"
      @click.stop
  >
    <!-- 置顶 -->
    <div class="menu-item" @click="handleMenuClick('bringToFront')">
      置顶
    </div>
    <!-- 上移一层 -->
    <div class="menu-item" @click="handleMenuClick('bringForward')">
      上移一层
    </div>
    <!-- 下移一层 -->
    <div class="menu-item" @click="handleMenuClick('sendBackwards')">
      下移一层
    </div>
    <!-- 置底 -->
    <div class="menu-item" @click="handleMenuClick('sendToBack')">
      置底
    </div>
    <!-- 分割线 -->
    <div class="menu-item divider"></div>
    <!-- 删除：有目标元素时才可用 -->
    <div
        class="menu-item danger"
        @click="handleMenuClick('delete')"
        :class="{ disabled: !contextmenu.targetObj }"
        :style="{ cursor: contextmenu.targetObj ? 'pointer' : 'not-allowed' }"
    >
      删除
    </div>
  </div>
</template>

<script setup>
import { computed, defineProps, defineEmits, ref, watch } from 'vue'
// 引入对应样式
import './CanvasContextMenu.scss'

// 接收App.vue传递的Props（与右键菜单状态完全匹配）
const props = defineProps({
  contextMenu: {
    type: Object,
    default: () => ({
      visible: false,
      x: 0,
      y: 0,
      targetObj: null
    }),
    required: true
  }
})

// 定义向App.vue触发的事件
const emit = defineEmits([
  'handle-context-menu', // 处理菜单操作
  'hide-context-menu'    // 隐藏菜单
])

// 局部状态：菜单坐标（防溢出）
const menuLeft = ref(0)
const menuTop = ref(0)

// 监听右键菜单状态变化，计算菜单位置
watch(
    () => props.contextMenu,
    (newMenu) => {
      if (newMenu.visible) {
        calcMenuPosition(newMenu.x, newMenu.y)
      }
    },
    { deep: true, immediate: true }
)

// 计算菜单位置：防溢出屏幕/画布容器
const calcMenuPosition = (x, y) => {
  // 获取窗口尺寸（基础防溢出）
  const winWidth = window.innerWidth
  const winHeight = window.innerHeight
  // 菜单默认宽高（与样式匹配）
  const menuW = 120
  const menuH = 180

  // 水平防溢出：右侧不够则左移
  let left = x
  if (x + menuW > winWidth) left = winWidth - menuW - 20
  // 垂直防溢出：底部不够则上移
  let top = y
  if (y + menuH > winHeight) top = winHeight - menuH - 20

  // 最小坐标限制（避免超出左侧/顶部）
  if (left < 20) left = 20
  if (top < 20) top = 20

  menuLeft.value = left
  menuTop.value = top
}

// 处理菜单项点击：触发App.vue事件 + 隐藏菜单
const handleMenuClick = (action) => {
  if (action === 'delete' && !props.contextmenu.targetObj) return
  // 向App.vue传递操作类型
  emit('handle-context-menu', action)
  // 点击后隐藏菜单
  emit('hide-context-menu')
}
</script>
