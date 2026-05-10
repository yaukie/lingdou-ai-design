<template>
  <div class="left-content-container" style="width: 280px; height: 100%; border-right: 1px solid #E5E6EB; background: #FFF;">
    <!-- 模板面板 -->
    <TemplatePanel
        v-if="activeTab === 'template'"
        :template-search="templateSearch"
        :template-tab="templateTab"
        :filtered-templates="filteredTemplates"
        @filter-templates="(search) => $emit('filter-templates', search)"
        @change-template-tab="(tab) => $emit('change-template-tab', tab)"
        @load-template="(template) => $emit('load-template', template)"
    />
    <!-- 文字面板 -->
    <TextPanel
        v-if="activeTab === 'text'"
        :art-fonts="artFonts"
        @add-normal-text="$emit('add-normal-text')"
        @add-art-text="(font) => $emit('add-art-text', font)"
    />
    <!-- 形状元素面板 -->
    <ElementPanel
        v-if="activeTab === 'element'"
        @add-element="(type) => $emit('add-element', type)"
    />
    <!-- 素材面板 -->
    <MaterialPanel
        v-if="activeTab === 'material'"
        :material-tab="materialTab"
        :current-materials="currentMaterials"
        @change-material-tab="$emit('change-material-tab', ...arguments)"
        @add-material="(material) => $emit('add-material', material)"
    />
    <!-- 图片面板 -->
    <ImagePanel
        v-if="activeTab === 'image'"
        :image-search="imageSearch"
        :filtered-images="filteredImages"
        @filter-images="(val) => $emit('filter-images', val)"
        @add-image-to-canvas="(url) => $emit('add-image-to-canvas', url)"
        @handle-local-image-upload="(e) => $emit('handle-local-image-upload', e)"
    />
    <!-- 背景面板 -->
    <BackgroundPanel
        v-if="activeTab === 'background'"
        :backgrounds="backgrounds"
        @set-canvas-background="$emit('set-canvas-background', ...arguments)"
    />
    <!-- 工具面板 -->
    <ToolPanel
        v-if="activeTab === 'tool'"
        :qr-content="qrContent"
        :barcode-content="barcodeContent"
        @generate-qr-code="$emit('generate-qr-code', ...arguments)"
        @generate-barcode="$emit('generate-barcode', ...arguments)"
    />
    <!-- AI面板 -->
    <AIPanel
        v-if="activeTab === 'ai'"
        :ai-prompt="aiPrompt"
        @ai-generate-text="$emit('ai-generate-text', ...arguments)"
        @ai-generate-image="$emit('ai-generate-image', ...arguments)"
        @ai-layout="$emit('ai-layout', ...arguments)"
    />
    <!-- 我的作品面板 -->
    <MinePanel
        v-if="activeTab === 'mine'"
        :my-works="myWorks"
        @open-work="(work) => $emit('open-work', work)"
        @delete-work="(workId) => $emit('delete-work', workId)"
    />
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'
// 引入9个面板组件（保留原有引入逻辑）
import TemplatePanel from './TemplatePanel.vue'
import TextPanel from './TextPanel.vue'
import ElementPanel from './ElementPanel.vue'
import MaterialPanel from './MaterialPanel.vue'
import ImagePanel from './ImagePanel.vue'
import BackgroundPanel from './BackgroundPanel.vue'
import ToolPanel from './ToolPanel.vue'
import AIPanel from './AIPanel.vue'
import MinePanel from './MinePanel.vue'

// 接收App.vue传递的所有Props（完全保留原有定义）
const props = defineProps({
  activeTab: {
    type: String,
    default: 'template'
  },
  // 模板面板
  templateSearch: String,
  templateTab: String,
  filteredTemplates: Array,
  // 文字面板
  artFonts: Array,
  // 素材面板
  materialTab: String,
  currentMaterials: Array,
  // 图片面板
  imageSearch: String,
  filteredImages: Array,
  // 背景面板
  backgrounds: Array,
  // 工具面板
  qrContent: String,
  barcodeContent: String,
  // AI面板
  aiPrompt: String,
  // 我的作品面板
  myWorks: Array
})

// 定义所有事件（完全保留原有事件列表）
const emit = defineEmits([
  // 模板面板
  'filter-templates', 'change-template-tab', 'load-template',
  // 文字面板
  'add-normal-text', 'add-art-text',
  // 元素面板
  'add-element',
  // 素材面板
  'change-material-tab', 'add-material',
  // 图片面板
  'filter-images', 'add-image-to-canvas', 'handle-local-image-upload',
  // 背景面板
  'set-canvas-background',
  // 工具面板
  'generate-qr-code', 'generate-barcode',
  // AI面板
  'ai-generate-text', 'ai-generate-image', 'ai-layout',
  // 我的作品面板
  'open-work', 'delete-work'
])
</script>

<style scoped>
.left-content-container {
  flex-shrink: 0;
}
</style>
