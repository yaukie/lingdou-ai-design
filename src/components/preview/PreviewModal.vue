<template>
  <div class="modal-mask" v-if="visible" @click="$emit('close')">
    <div class="preview-content" @click.stop>
      <div class="preview-header">
        <h4>作品预览</h4>
        <button class="modal-close" @click="$emit('close')">×</button>
      </div>
      <div class="preview-body">
        <img :src="previewImg" alt="作品预览" class="preview-img">
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  visible: {
    type: Boolean,
    required: true
  },
  previewImg: {
    type: String,
    required: true
  }
})

defineEmits(['close'])
</script>

<style lang="scss" scoped>
@import './PreviewModal.scss';
</style>
