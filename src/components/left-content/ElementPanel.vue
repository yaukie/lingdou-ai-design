<template>
  <div class="panel-container">
    <div class="panel-title">基础形状</div>
    <!-- 形状按钮列表 -->
    <div class="panel-content" style="grid-template-columns: repeat(3, 1fr);">
      <div class="shape-btn" @click="$emit('add-element', 'rect')">
        <div class="shape-icon">▭</div>
        <div>矩形</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'circle')">
        <div class="shape-icon">●</div>
        <div>圆形</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'ellipse')">
        <div class="shape-icon">⬭</div>
        <div>椭圆</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'triangle')">
        <div class="shape-icon">▲</div>
        <div>三角形</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'ring')">
        <div class="shape-icon">⭕</div>
        <div>环形</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'line')">
        <div class="shape-icon">─</div>
        <div>直线</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'arrow')">
        <div class="shape-icon">➡️</div>
        <div>右箭头</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'leftArrow')">
        <div class="shape-icon">⬅️</div>
        <div>左箭头</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'upArrow')">
        <div class="shape-icon">⬆️</div>
        <div>上箭头</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'downArrow')">
        <div class="shape-icon">⬇️</div>
        <div>下箭头</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'doubleArrow')">
        <div class="shape-icon">↔️</div>
        <div>双箭头</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'dashedLine')">
        <div class="shape-icon">- - -</div>
        <div>虚线</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'diamond')">
        <div class="shape-icon">◆</div>
        <div>菱形</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'pentagon')">
        <div class="shape-icon">⬟</div>
        <div>五边形</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'hexagon')">
        <div class="shape-icon">⬢</div>
        <div>六边形</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'star')">
        <div class="shape-icon">★</div>
        <div>星形</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'heart')">
        <div class="shape-icon">♥</div>
        <div>心形</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'cloud')">
        <div class="shape-icon">☁️</div>
        <div>云朵</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'roundedRect')">
        <div class="shape-icon">▢</div>
        <div>圆角矩形</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'parallelogram')">
        <div class="shape-icon">▱</div>
        <div>平行四边形</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'trapezoid')">
        <div class="shape-icon">⏢</div>
        <div>梯形</div>
      </div>
      <div class="shape-btn" @click="$emit('add-element', 'wave')">
        <div class="shape-icon">~</div>
        <div>波浪线</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'
import './left-content-common.scss'

// 无Props，直接触发添加元素事件
const emit = defineEmits(['add-element'])
</script>
