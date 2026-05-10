<template>
  <div class="right-content">
    <!-- 标签头 -->
    <div class="tab-header">
      <button
          class="tab-btn"
          :class="{ active: activeRightTab === 'layers' }"
          @click="switchTab('layers')"
      >
        图层
      </button>
      <button
          class="tab-btn"
          :class="{ active: activeRightTab === 'settings' }"
          @click="switchTab('settings')"
      >
        设置
      </button>
    </div>

    <!-- 图层面板（激活layers标签时显示） -->
    <LayersPanel
        v-if="activeRightTab === 'layers'"
        :layers="layers"
        :active-layer-id="activeLayerId"
        :is-canvas-visible="isCanvasVisible"
        @select-layer="$emit('select-layer', $event)"
        @layer-move-up="$emit('layer-move-up', $event)"
        @layer-move-down="$emit('layer-move-down', $event)"
        @layer-bring-to-front="$emit('layer-bring-to-front', $event)"
        @layer-send-to-back="$emit('layer-send-to-back', $event)"
        @toggle-layer-visible="$emit('toggle-layer-visible', $event)"
        @rename-layer="$emit('rename-layer', $event)"
        @delete-layer="$emit('delete-layer', $event)"
    />

    <!-- 设置面板（激活settings标签时显示） -->
    <SettingsPanel
        v-if="activeRightTab === 'settings'"
        :active-layer-id="activeLayerId"
        :canvas-config="canvasConfig"
        :active-element="activeElement"
        :layers="layers"
        @set-canvas-size="$emit('set-canvas-size', $event)"
        @set-canvas-bg="$emit('set-canvas-bg', $event)"
        @select-canvas-bg-image="$emit('select-canvas-bg-image')"
        @toggle-canvas-visible="$emit('toggle-canvas-visible')"
        @save-canvas-config="$emit('save-canvas-config')"
        @reset-canvas="$emit('reset-canvas')"
        @update-element-prop="$emit('update-element-prop', $event)"
        @toggle-element-lock="$emit('toggle-element-lock', $event)"
        @element-center="(layerId, type) => $emit('element-center', layerId, type)"
        @element-reset="$emit('element-reset', $event)"
    />
  </div>
</template>

<script setup>
import { defineProps, defineEmits, computed } from 'vue';
import LayersPanel from './LayersPanel.vue';
import SettingsPanel from './SettingsPanel.vue';

// 定义Props：补全子组件所需的所有属性，明确类型和默认值
const props = defineProps({
  // 右侧面板激活的标签（layers/settings）
  activeRightTab: {
    type: String,
    required: true,
    validator: (val) => ['layers', 'settings'].includes(val)
  },
  // 图层列表（传递给两个子组件）
  layers: {
    type: Array,
    required: true,
    default: () => []
  },
  // 当前选中的图层ID
  activeLayerId: {
    type: [String, Number],
    required: true,
    default: 'background'
  },
  // 画布配置（传递给SettingsPanel）
  canvasConfig: {
    type: Object,
    required: true,
    default: () => ({ width: 800, height: 600, bgColor: '#FFFFFF', visible: true })
  },
  // 画布可见性（传递给LayersPanel）
  isCanvasVisible: {
    type: Boolean,
    required: true,
    default: true
  }
});

// 计算属性：根据activeLayerId从layers中匹配当前选中的元素（传递给SettingsPanel）
const activeElement = computed(() => {
  // 背景图层无对应element，返回null
  if (props.activeLayerId === 'background') return null;
  // 从图层列表中找到当前选中的元素
  return props.layers.find(layer => layer.id === props.activeLayerId) || null;
});

// 定义事件：包含所有子组件需要转发给父组件的事件
const emit = defineEmits([
  // 标签切换事件
  'update:active-right-tab',
  // LayersPanel 事件
  'select-layer',
  'layer-move-up',
  'layer-move-down',
  'layer-bring-to-front',
  'layer-send-to-back',
  'toggle-layer-visible',
  'rename-layer',
  'delete-layer',
  // SettingsPanel 画布相关事件
  'set-canvas-size',
  'set-canvas-bg',
  'select-canvas-bg-image',
  'toggle-canvas-visible',
  'save-canvas-config',
  'reset-canvas',
  // SettingsPanel 元素相关事件
  'update-element-prop',
  'toggle-element-lock',
  'element-center',
  'element-reset'
]);

// 切换标签：触发事件通知父组件更新标签状态
const switchTab = (tab) => {
  window.$message.info("点击了")
  emit('update:active-right-tab', tab);
};
</script>

<style scoped>
.right-content {
  width: 320px;
  height: 100%;
  background: #fff;
  border-left: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
}

.tab-header {
  display: flex;
  border-bottom: 1px solid #e5e7eb;
}

.tab-btn {
  flex: 1;
  padding: 10px 0;
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 14px;
  color: #666;
  transition: all 0.2s ease;
}

.tab-btn:hover {
  color: #165dff;
}

.tab-btn.active {
  border-bottom: 2px solid #165dff;
  color: #165dff;
  font-weight: 500;
}
</style>
