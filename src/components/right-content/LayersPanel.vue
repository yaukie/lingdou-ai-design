<template>
  <div class="panel-inner">
    <div class="panel-subtitle">图层管理</div>
    <!-- 背景图层（固定最底层，不可删除） -->
    <div class="layer-item" :class="{ active: activeLayerId === 'background' }" @click="$emit('select-layer', 'background')">
      <div class="layer-icon">🖼️</div>
      <div class="layer-name">画布背景</div>
      <div class="layer-actions">
        <div class="action-btn" @click.stop="toggleLayerVisible('background')" :title="isCanvasVisible ? '隐藏' : '显示'">
          {{ isCanvasVisible ? '👁️' : '🙈' }}
        </div>
      </div>
    </div>
    <!-- 普通图层列表（画布元素，倒序反转后显示） -->
    <div v-if="layers.length === 0" class="empty-state" style="padding: 20px 0;">
      <div class="empty-icon">📄</div>
      <div>暂无图层，请添加元素</div>
    </div>
    <div
        v-for="(layer, index) in layers"
        :key="layer.id"
        class="layer-item"
        :class="{ active: activeLayerId === layer.id }"
        @click="$emit('select-layer', layer.id)"
        @dblclick="startRename(layer.id)"
    >
      <!-- 图层图标（根据类型区分） -->
      <div class="layer-icon">{{ getLayerIcon(layer.type) }}</div>
      <!-- 图层名称/重命名输入框 -->
      <div v-if="renameId !== layer.id" class="layer-name">{{ layer.name }}</div>
      <input
          v-else
          class="layer-rename-input"
          v-model="renameValue"
          :ref="el => el && renameId === layer.id ? renameInputRef = el : null"
          @blur="endRename(layer.id)"
          @keyup.enter="endRename(layer.id)"
          @keyup.esc="cancelRename"
      />
      <!-- 图层操作按钮（hover显示） -->
      <div class="layer-actions">
        <div class="action-btn" @click.stop="toggleLayerVisible(layer.id)" :title="layer.visible ? '隐藏' : '显示'">
          {{ layer.visible ? '👁️' : '🙈' }}
        </div>
        <div class="action-btn" @click.stop="handleLayerMoveUp(layer.id)" :class="{ disabled: index === 0 }" title="上移一层">
          ▲
        </div>
        <div class="action-btn" @click.stop="handleLayerMoveDown(layer.id)" :class="{ disabled: index === layers.length - 1 }" title="下移一层">
          ▼
        </div>
        <div class="action-btn" @click.stop="handleLayerBringToFront(layer.id)" :class="{ disabled: index === 0 }" title="置顶">
          ⬆️
        </div>
        <div class="action-btn" @click.stop="handleLayerSendToBack(layer.id)" :class="{ disabled: index === layers.length - 1 }" title="置底">
          ⬇️
        </div>
        <div class="action-btn" @click.stop="handleDeleteLayer(layer.id)" title="删除" style="color: #ff4d4f;">
          ✕
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits, ref, watch, nextTick } from 'vue'
import './right-common.scss'

// 接收App.vue传递的Props（与Fabric画布实时联动）
const props = defineProps({
  // 图层列表（{id, name, type, visible}）
  layers: {
    type: Array,
    default: () => [],
    required: true
  },
  // 选中的图层ID
  activeLayerId: {
    type: [String, Number],
    default: 'background',
    required: true
  },
  // 画布背景可见性
  isCanvasVisible: {
    type: Boolean,
    default: true
  }
})

// 定义触发至App.vue的事件（所有图层操作均由App.vue处理Fabric画布逻辑）
const emit = defineEmits([
  'select-layer',    // 选中图层
  'layer-move-up',   // 图层上移
  'layer-move-down', // 图层下移
  'layer-bring-to-front', // 图层置顶
  'layer-send-to-back',   // 图层置底
  'toggle-layer-visible',// 切换图层可见性
  'rename-layer',    // 重命名图层
  'delete-layer'     // 删除图层
])

// 局部状态：重命名相关
const renameId = ref(null)    // 正在重命名的图层ID
const renameValue = ref('')   // 重命名输入值
const renameInputRef = ref(null) // 重命名输入框Ref

// 根据图层类型返回专属图标（直观区分）
const getLayerIcon = (type) => {
  const iconMap = {
    text: '📝',
    rect: '▭',
    circle: '●',
    triangle: '▲',
    line: '─',
    arrow: '➡️',
    image: '🖼️',
    qr: '📱',
    barcode: '📊'
  }
  return iconMap[type] || '🔷'
}

// 切换图层可见性（阻止事件冒泡，避免触发图层选中）
const toggleLayerVisible = (id) => {
  emit('toggle-layer-visible', id)
}

// 处理图层上移
const handleLayerMoveUp = (id) => {
  emit('select-layer', id)
  emit('layer-move-up', id)
}

// 处理图层下移
const handleLayerMoveDown = (id) => {
  emit('select-layer', id)
  emit('layer-move-down', id)
}

// 处理图层置顶
const handleLayerBringToFront = (id) => {
  emit('select-layer', id)
  emit('layer-bring-to-front', id)
}

// 处理图层置底
const handleLayerSendToBack = (id) => {
  emit('select-layer', id)
  emit('layer-send-to-back', id)
}

// 开始重命名
const startRename = (id) => {
  // 找到当前图层
  const layer = props.layers.find(item => item.id === id)
  if (!layer) return
  renameId.value = id
  renameValue.value = layer.name
  // 自动聚焦输入框
  nextTick(() => {
    if (renameInputRef && typeof renameInputRef.focus === 'function') {
      renameInputRef.focus()
      renameInputRef.select()
    }
  })
}

// 结束重命名（失焦/回车）
const endRename = (id) => {
  if (!renameValue.value.trim()) {
    alert('图层名称不能为空！')
    return
  }
  emit('rename-layer', { id, name: renameValue.value.trim() })
  cancelRename()
}

// 取消重命名（ESC）
const cancelRename = () => {
  renameId.value = null
  renameValue.value = ''
}

// 删除图层：确认弹窗，防止误删
const handleDeleteLayer = (id) => {
  if (confirm('确定要删除该图层吗？删除后无法恢复！')) {
    emit('delete-layer', id)
  }
}

// 监听图层列表变化，若重命名的图层被删除，自动取消重命名
watch(
    () => props.layers,
    (newLayers) => {
      if (renameId.value && !newLayers.find(item => item.id === renameId.value)) {
        cancelRename()
      }
    },
    { deep: true }
)
</script>
