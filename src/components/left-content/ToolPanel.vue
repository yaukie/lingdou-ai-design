<template>
  <div class="panel-container">
    <div class="panel-title">实用工具</div>
    <!-- 二维码生成 -->
    <div style="font-size: 14px; color: $text; margin: 0 0 8px;">二维码生成</div>
    <input
        type="text"
        class="panel-input"
        placeholder="输入二维码内容（如网址/文字）"
        v-model="qrContent"
    />
    <button
        class="panel-btn primary"
        :disabled="!qrContent"
        @click="emit('generate-qr-code')"
    >
      生成并添加二维码
    </button>

    <div style="height: 12px; border-bottom: 1px solid $border; margin: 16px 0;"></div>

    <!-- 条形码生成 -->
    <div style="font-size: 14px; color: $text; margin: 0 0 8px;">条形码生成（EAN13）</div>
    <input
        type="text"
        class="panel-input"
        placeholder="输入至少12位数字"
        v-model="barcodeContent"
        maxlength="13"
        oninput="value=value.replace(/\D/g,'')"
    />
    <button
        class="panel-btn primary"
        :disabled="barcodeContent.length < 12"
        @click="emit('generate-barcode')"
    >
      生成并添加条形码
    </button>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'
import './left-content-common.scss'

// 接收父组件Props
const props = defineProps({
  qrContent: {
    type: String,
    default: 'https://www.aliyun.com'
  },
  barcodeContent: {
    type: String,
    default: '123456789012'
  }
})

// 定义触发事件
const emit = defineEmits(['generate-qr-code', 'generate-barcode'])

// 同步父组件值（用于禁用判断）
const qrContent = props.qrContent
const barcodeContent = props.barcodeContent
</script>
