<template>
  <header class="editor-header">
    <div class="header-logo">
      <h2>灵豆设计器</h2>
    </div>
    <div class="header-toolbar">
      <!-- 文件菜单 -->
      <div class="dropdown">
        <button class="header-btn dropdown-toggle">文件</button>
        <div class="dropdown-menu">
          <div class="dropdown-item" @click="$emit('trigger-image-upload')">插入本地图片</div>
          <div class="dropdown-item" @click="$emit('import-psd')">导入PSD文件</div>
          <div class="dropdown-item" @click="$emit('import-json')">导入JSON文件</div>
          <div class="dropdown-item" @click="$emit('export-json')">导出JSON文件</div>
        </div>
      </div>
      <!-- 撤销/恢复 -->
      <button class="header-btn" @click="$emit('handle-undo')" :disabled="!canUndo">撤销</button>
      <button class="header-btn" @click="$emit('handle-redo')" :disabled="!canRedo">恢复</button>
      <!-- 画布缩放 -->
      <div class="dropdown">
        <button class="header-btn dropdown-toggle">{{ canvasScale }}%</button>
        <div class="dropdown-menu scale-menu">
          <div class="dropdown-item" @click="$emit('set-canvas-scale', 50)">50%</div>
          <div class="dropdown-item" @click="$emit('set-canvas-scale', 75)">75%</div>
          <div class="dropdown-item" @click="$emit('set-canvas-scale', 100)">100%</div>
          <div class="dropdown-item" @click="$emit('set-canvas-scale', 125)">125%</div>
          <div class="dropdown-item" @click="$emit('set-canvas-scale', 150)">150%</div>
          <div class="dropdown-item" @click="$emit('set-canvas-scale', 200)">200%</div>
        </div>
      </div>
      <!-- 预览/保存/导出 -->
      <button class="header-btn" @click="$emit('toggle-preview')">预览</button>
      <button class="header-btn" @click="$emit('save-work')">保存</button>
      <button class="header-btn header-btn-primary" @click="$emit('export-as-png')">下载作品</button>
    </div>
  </header>
</template>

<script setup>
defineProps({
  canvasScale: {
    type: Number,
    required: true
  },
  canUndo: {
    type: Boolean,
    required: true
  },
  canRedo: {
    type: Boolean,
    required: true
  }
})

defineEmits([
  'trigger-image-upload',
  'import-psd',
  'import-json',
  'export-json',
  'handle-undo',
  'handle-redo',
  'set-canvas-scale',
  'toggle-preview',
  'save-work',
  'export-as-png'
])
</script>

<style lang="scss" scoped>
@import './EditorHeader.scss';
</style>
