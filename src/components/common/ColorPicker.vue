<template>
  <div class="color-picker-container">
    <!-- 颜色预览 -->
    <div 
      class="color-preview"
      :style="{ backgroundColor: currentColor }"
      @click="toggleColorPicker"
    >
      <span class="color-value">{{ formatColor(currentColor) }}</span>
    </div>

    <!-- 颜色选择器面板 -->
    <div v-if="isOpen" class="color-picker-panel" ref="colorPickerPanel">
      <!-- 颜色模式选项 -->
      <div class="color-mode-tabs">
        <button 
          v-for="mode in colorModes" 
          :key="mode.value"
          :class="['mode-tab', { active: selectedMode === mode.value }]"
          @click="selectedMode = mode.value"
        >
          {{ mode.label }}
        </button>
      </div>

      <!-- 纯色模式 -->
      <div v-if="selectedMode === 'solid'" class="solid-color-mode">
        <!-- 颜色选择器 -->
        <div class="color-wheel-container">
          <div 
            class="color-wheel"
            ref="colorWheel"
            @mousedown="startColorPick"
          >
            <div 
              class="color-wheel-pointer"
              :style="{ 
                left: `${huePosition.x}px`, 
                top: `${huePosition.y}px` 
              }"
            ></div>
          </div>
        </div>

        <!-- 亮度滑块 -->
        <div class="brightness-slider-container">
          <div 
            class="brightness-slider"
            ref="brightnessSlider"
            @mousedown="startBrightnessPick"
          >
            <div 
              class="brightness-slider-pointer"
              :style="{ left: `${brightnessPosition}px` }"
            ></div>
          </div>
        </div>

        <!-- 颜色值输入 -->
        <div class="color-value-inputs">
          <input 
            type="text"
            class="color-value-input"
            v-model="hexColor"
            @change="updateColorFromHex"
            placeholder="#000000"
          />
          <div class="hsl-inputs">
            <input 
              type="number"
              class="hsl-input"
              v-model.number="hslHue"
              @change="updateColorFromHSL"
              min="0"
              max="360"
              step="1"
              placeholder="H"
            />
            <input 
              type="number"
              class="hsl-input"
              v-model.number="hslSaturation"
              @change="updateColorFromHSL"
              min="0"
              max="100"
              step="1"
              placeholder="S"
            />
            <input 
              type="number"
              class="hsl-input"
              v-model.number="hslLightness"
              @change="updateColorFromHSL"
              min="0"
              max="100"
              step="1"
              placeholder="L"
            />
          </div>
          <div class="rgb-inputs">
            <input 
              type="number"
              class="rgb-input"
              v-model.number="rgbRed"
              @change="updateColorFromRGB"
              min="0"
              max="255"
              step="1"
              placeholder="R"
            />
            <input 
              type="number"
              class="rgb-input"
              v-model.number="rgbGreen"
              @change="updateColorFromRGB"
              min="0"
              max="255"
              step="1"
              placeholder="G"
            />
            <input 
              type="number"
              class="rgb-input"
              v-model.number="rgbBlue"
              @change="updateColorFromRGB"
              min="0"
              max="255"
              step="1"
              placeholder="B"
            />
          </div>
          <input 
            type="number"
            class="alpha-value-input"
            v-model.number="alpha"
            @change="updateColorWithAlpha"
            min="0"
            max="1"
            step="0.01"
            placeholder="1"
          />
        </div>
      </div>

      <!-- 线性渐变模式 -->
      <div v-else-if="selectedMode === 'linear'" class="gradient-mode">
        <div class="gradient-preview" :style="{ background: linearGradient }">
        </div>
        <div class="gradient-controls">
          <input 
            type="range"
            v-model.number="linearAngle"
            min="0"
            max="360"
            step="1"
            @input="updateLinearGradient"
          />
          <span class="angle-value">{{ linearAngle }}°</span>
        </div>
        <!-- 渐变颜色 stops 控制 -->
        <div class="gradient-stops">
          <div 
            v-for="(stop, index) in linearGradientStops" 
            :key="index"
            class="gradient-stop"
          >
            <input 
              type="color"
              v-model="stop.color"
              @change="updateLinearGradient"
            />
            <input 
              type="range"
              v-model.number="stop.position"
              min="0"
              max="100"
              step="1"
              @input="updateLinearGradient"
            />
            <button 
              class="remove-stop-btn"
              @click="removeLinearStop(index)"
            >
              ×
            </button>
          </div>
          <button 
            class="add-stop-btn"
            @click="addLinearStop"
          >
            + 添加颜色
          </button>
        </div>
      </div>

      <!-- 径向渐变模式 -->
      <div v-else-if="selectedMode === 'radial'" class="gradient-mode">
        <div class="gradient-preview" :style="{ background: radialGradient }">
        </div>
        <!-- 渐变颜色 stops 控制 -->
        <div class="gradient-stops">
          <div 
            v-for="(stop, index) in radialGradientStops" 
            :key="index"
            class="gradient-stop"
          >
            <input 
              type="color"
              v-model="stop.color"
              @change="updateRadialGradient"
            />
            <input 
              type="range"
              v-model.number="stop.position"
              min="0"
              max="100"
              step="1"
              @input="updateRadialGradient"
            />
            <button 
              class="remove-stop-btn"
              @click="removeRadialStop(index)"
            >
              ×
            </button>
          </div>
          <button 
            class="add-stop-btn"
            @click="addRadialStop"
          >
            + 添加颜色
          </button>
        </div>
      </div>

      <!-- 图案模式 -->
      <div v-else-if="selectedMode === 'pattern'" class="pattern-mode">
        <div class="pattern-preview">
          <div 
            v-for="pattern in patterns" 
            :key="pattern.value"
            :class="['pattern-item', { active: selectedPattern === pattern.value }]"
            @click="selectedPattern = pattern.value"
          >
            <div 
              class="pattern-swatch"
              :style="{ backgroundImage: pattern.value }"
            ></div>
            <span class="pattern-name">{{ pattern.label }}</span>
          </div>
          <!-- 本地文件上传 -->
          <div 
            class="pattern-item upload"
            @click="triggerFileUpload"
          >
            <div class="pattern-swatch upload-swatch">
              <span class="upload-icon">+</span>
              <span class="upload-text">上传图案</span>
            </div>
            <span class="pattern-name">本地文件</span>
          </div>
          <input 
            type="file" 
            ref="fileInput"
            accept="image/*"
            style="display: none"
            @change="handleFileUpload"
          />
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="color-picker-actions">
        <button class="action-btn cancel" @click="cancelColorSelection">取消</button>
        <button class="action-btn confirm" @click="confirmColorSelection">确定</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';

// Props
const props = defineProps({
  modelValue: {
    type: String,
    default: '#000000'
  }
});

// Emits
const emit = defineEmits(['update:modelValue']);

// Reactive refs
const isOpen = ref(false);
const selectedMode = ref('solid');
const currentColor = ref(props.modelValue);
const tempColor = ref(props.modelValue);
const colorPickerPanel = ref<HTMLElement | null>(null);
const colorWheel = ref<HTMLElement | null>(null);
const brightnessSlider = ref<HTMLElement | null>(null);
const huePosition = ref({ x: 0, y: 0 });
const brightnessPosition = ref(0);
const hexColor = ref('#000000');
const rgbRed = ref(0);
const rgbGreen = ref(0);
const rgbBlue = ref(0);
const hslHue = ref(0);
const hslSaturation = ref(100);
const hslLightness = ref(50);
const alpha = ref(1);
const linearAngle = ref(90);
const fileInput = ref<HTMLInputElement | null>(null);

// Color modes
const colorModes = [
  { label: '纯色', value: 'solid' },
  { label: '线性', value: 'linear' },
  { label: '径向', value: 'radial' },
  { label: '图案', value: 'pattern' }
];

// Gradient stops
const linearGradientStops = ref([
  { color: '#ff0000', position: 0 },
  { color: '#0000ff', position: 100 }
]);

const radialGradientStops = ref([
  { color: '#ffffff', position: 0 },
  { color: '#000000', position: 100 }
]);

// Patterns
const patterns = [
  { label: '网格', value: 'url("data:image/svg+xml,%3Csvg width=\"20\" height=\"20\" viewBox=\"0 0 20 20\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cg fill=\"%233b82f6\" fill-opacity=\"0.2\" fill-rule=\"evenodd\"%3E%3Ccircle cx=\"3\" cy=\"3\" r=\"3\"/%3E%3Ccircle cx=\"13\" cy=\"13\" r=\"3\"/%3E%3C/g%3E%3C/svg%3E")' },
  { label: '条纹', value: 'url("data:image/svg+xml,%3Csvg width=\"40\" height=\"1\" viewBox=\"0 0 40 1\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cpath d=\"M0 0h20v1H0z\" fill=\"%233b82f6\" fill-opacity=\"0.2\"/%3E%3C/svg%3E")' },
  { label: '斜条纹', value: 'url("data:image/svg+xml,%3Csvg width=\"100\" height=\"100\" viewBox=\"0 0 100 100\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cpath d=\"M11 18c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm48 25c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm-43-7c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm63 31c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM34 90c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm56-76c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM12 86c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm28-65c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm23-11c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-6 60c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm29 22c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zM32 63c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm57-13c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-9-21c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM60 91c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM35 41c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM12 60c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2z\" fill=\"%233b82f6\" fill-opacity=\"0.2\" fill-rule=\"evenodd\"/%3E%3C/svg%3E")' },
  { label: '棋盘格', value: 'url("data:image/svg+xml,%3Csvg width=\"20\" height=\"20\" viewBox=\"0 0 20 20\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cg fill=\"%233b82f6\" fill-opacity=\"0.2\" fill-rule=\"evenodd\"%3E%3Cpath d=\"M0 0h10v10H0V0zm10 10h10v10H10V10z\"/%3E%3C/g%3E%3C/svg%3E")' },
  { label: '波浪线', value: 'url("data:image/svg+xml,%3Csvg width=\"100\" height=\"100\" viewBox=\"0 0 100 100\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cpath d=\"M0,50 Q25,25 50,50 T100,50\" stroke=\"%233b82f6\" stroke-width=\"2\" fill=\"none\" stroke-opacity=\"0.5\"/%3E%3Cpath d=\"M0,60 Q25,35 50,60 T100,60\" stroke=\"%233b82f6\" stroke-width=\"2\" fill=\"none\" stroke-opacity=\"0.5\"/%3E%3C/svg%3E")' },
  { label: '六边形', value: 'url("data:image/svg+xml,%3Csvg width=\"28\" height=\"49\" viewBox=\"0 0 28 49\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cg fill=\"%233b82f6\" fill-opacity=\"0.2\" fill-rule=\"evenodd\"%3E%3Cpath d=\"M13.99 9.25l13 7.5v15l-13 7.5L1 31.75v-15l12.99-7.5zM3 17.9v12.7l10.99 6.34 11-6.35V17.9l-11-6.34L3 17.9zM0 15l12.98-7.5V0h-2v6.35L0 12.69v2.3zm0 18.5L12.98 41v8h-2v-6.85L0 35.81v-2.3zM15 0v7.5L27.99 15H28v-2.31h-.01L17 6.35V0h-2zm0 49v-8l12.99-7.5H28v2.31h-.01L17 42.15V49h-2z\"/%3E%3C/g%3E%3C/svg%3E")' },
  { label: '十字', value: 'url("data:image/svg+xml,%3Csvg width=\"40\" height=\"40\" viewBox=\"0 0 40 40\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cg fill=\"%233b82f6\" fill-opacity=\"0.2\" fill-rule=\"evenodd\"%3E%3Cpath d=\"M20 20c0 5.523-4.477 10-10 10s-10-4.477-10-10 4.477-10 10-10 10 4.477 10 10zm0 0c0 5.523 4.477 10 10 10s10-4.477 10-10-4.477-10-10-10-10 4.477-10 10zm0 0c0 5.523-4.477 10-10 10s-10-4.477-10-10 4.477-10 10-10 10 4.477 10 10zm0 0c0 5.523 4.477 10 10 10s10-4.477 10-10-4.477-10-10-10-10 4.477-10 10z\"/%3E%3C/g%3E%3C/svg%3E")' },
  { label: '星形', value: 'url("data:image/svg+xml,%3Csvg width=\"40\" height=\"40\" viewBox=\"0 0 40 40\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cpath d=\"M20 22.5l-7.5 7.5 1.5-9 7.5-7.5 7.5 7.5 1.5 9-7.5-7.5z\" fill=\"%233b82f6\" fill-opacity=\"0.2\"/%3E%3C/svg%3E")' },
  { label: '圆形', value: 'url("data:image/svg+xml,%3Csvg width=\"20\" height=\"20\" viewBox=\"0 0 20 20\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Ccircle cx=\"10\" cy=\"10\" r=\"3\" fill=\"%233b82f6\" fill-opacity=\"0.2\"/%3E%3C/svg%3E")' },
  { label: '三角形', value: 'url("data:image/svg+xml,%3Csvg width=\"20\" height=\"20\" viewBox=\"0 0 20 20\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cpath d=\"M10 2L2 18h16L10 2z\" fill=\"%233b82f6\" fill-opacity=\"0.2\"/%3E%3C/svg%3E")' }
];

// 设置默认图案
const selectedPattern = ref(patterns[0].value);

// Computed properties
const linearGradient = computed(() => {
  const stops = linearGradientStops.value.map(stop => `${stop.color} ${stop.position}%`).join(', ');
  return `linear-gradient(${linearAngle.value}deg, ${stops})`;
});

const radialGradient = computed(() => {
  const stops = radialGradientStops.value.map(stop => `${stop.color} ${stop.position}%`).join(', ');
  return `radial-gradient(circle, ${stops})`;
});

// Methods
const toggleColorPicker = () => {
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
    }, 0);
  } else {
    document.removeEventListener('mousedown', handleClickOutside);
  }
};

const handleClickOutside = (event: MouseEvent) => {
  if (colorPickerPanel.value && !colorPickerPanel.value.contains(event.target as Node)) {
    isOpen.value = false;
    document.removeEventListener('mousedown', handleClickOutside);
  }
};

const startColorPick = (event: MouseEvent) => {
  event.preventDefault();
  const updateColor = (e: MouseEvent) => {
    if (colorWheel.value) {
      const rect = colorWheel.value.getBoundingClientRect();
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
      const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
      
      // 计算与中心点的距离和角度
      const dx = x - centerX;
      const dy = y - centerY;
      const distance = Math.min(Math.sqrt(dx * dx + dy * dy), centerX);
      const angle = Math.atan2(dy, dx) * 180 / Math.PI + 90; // 转换为0-360度，从顶部开始
      
      // 计算色相和饱和度
      const hue = Math.floor((angle + 360) % 360);
      const saturation = Math.floor((distance / centerX) * 100);
      
      huePosition.value = { x, y };
      hslHue.value = hue;
      hslSaturation.value = saturation;
      hslLightness.value = 50;
      
      // Calculate RGB values from HSL
      const lightness = 0.5; // 固定亮度为50%，因为颜色轮本身就是基于50%亮度的
      const c = (1 - Math.abs(2 * lightness - 1)) * saturation / 100;
      const chromaX = c * (1 - Math.abs((hue / 60) % 2 - 1));
      const m = lightness - c / 2;
      let r = 0, g = 0, b = 0;
      
      if (0 <= hue && hue < 60) {
        r = c; g = chromaX; b = 0;
      } else if (60 <= hue && hue < 120) {
        r = chromaX; g = c; b = 0;
      } else if (120 <= hue && hue < 180) {
        r = 0; g = c; b = chromaX;
      } else if (180 <= hue && hue < 240) {
        r = 0; g = chromaX; b = c;
      } else if (240 <= hue && hue < 300) {
        r = chromaX; g = 0; b = c;
      } else if (300 <= hue && hue < 360) {
        r = c; g = 0; b = chromaX;
      }
      
      rgbRed.value = Math.round((r + m) * 255);
      rgbGreen.value = Math.round((g + m) * 255);
      rgbBlue.value = Math.round((b + m) * 255);
      
      // 计算HEX值从RGB
      const hexR = rgbRed.value.toString(16).padStart(2, '0');
      const hexG = rgbGreen.value.toString(16).padStart(2, '0');
      const hexB = rgbBlue.value.toString(16).padStart(2, '0');
      hexColor.value = `#${hexR}${hexG}${hexB}`;
      
      tempColor.value = `hsl(${hue}, ${saturation}%, 50%)`;
    }
  };

  const stopColorPick = () => {
    document.removeEventListener('mousemove', updateColor);
    document.removeEventListener('mouseup', stopColorPick);
  };

  updateColor(event);
  document.addEventListener('mousemove', updateColor);
  document.addEventListener('mouseup', stopColorPick);
};

const startBrightnessPick = (event: MouseEvent) => {
  event.preventDefault();
  const updateBrightness = (e: MouseEvent) => {
    if (brightnessSlider.value) {
      const rect = brightnessSlider.value.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
      brightnessPosition.value = x;
      // Calculate brightness based on position
      const brightness = Math.floor((x / rect.width) * 100);
      hslHue.value = 0;
      hslSaturation.value = 0;
      hslLightness.value = brightness;
      
      // Calculate RGB values from brightness (grayscale)
      const rgbValue = Math.round((brightness / 100) * 255);
      rgbRed.value = rgbValue;
      rgbGreen.value = rgbValue;
      rgbBlue.value = rgbValue;
      
      // 计算HEX值从RGB
      const hexValue = rgbValue.toString(16).padStart(2, '0');
      hexColor.value = `#${hexValue}${hexValue}${hexValue}`;
      
      tempColor.value = `hsl(0, 0%, ${brightness}%)`;
    }
  };

  const stopBrightnessPick = () => {
    document.removeEventListener('mousemove', updateBrightness);
    document.removeEventListener('mouseup', stopBrightnessPick);
  };

  updateBrightness(event);
  document.addEventListener('mousemove', updateBrightness);
  document.addEventListener('mouseup', stopBrightnessPick);
};

const formatColor = (color: string) => {
  if (!color) return '';
  if (color.startsWith('#')) {
    return color.toUpperCase();
  }
  return color;
};

const updateColorFromHex = () => {
  if (/^#([0-9A-F]{3}){1,2}$/i.test(hexColor.value)) {
    // 更新临时颜色值
    tempColor.value = hexColor.value;
    
    // 计算RGB值从HEX
    let hex = hexColor.value.replace('#', '');
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    
    rgbRed.value = r;
    rgbGreen.value = g;
    rgbBlue.value = b;
    
    // 计算HSL值从RGB
    const rNorm = r / 255;
    const gNorm = g / 255;
    const bNorm = b / 255;
    
    const max = Math.max(rNorm, gNorm, bNorm);
    const min = Math.min(rNorm, gNorm, bNorm);
    let hue = 0;
    let saturation = 0;
    const lightness = (max + min) / 2;
    
    if (max !== min) {
      const delta = max - min;
      saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
      
      switch (max) {
        case rNorm: hue = (gNorm - bNorm) / delta + (gNorm < bNorm ? 6 : 0); break;
        case gNorm: hue = (bNorm - rNorm) / delta + 2; break;
        case bNorm: hue = (rNorm - gNorm) / delta + 4; break;
      }
      
      hue *= 60;
    }
    
    hslHue.value = Math.round(hue);
    hslSaturation.value = Math.round(saturation * 100);
    hslLightness.value = Math.round(lightness * 100);
    
    // 更新颜色轮和亮度滑块的位置
    if (colorWheel.value) {
      const rect = colorWheel.value.getBoundingClientRect();
      huePosition.value = {
        x: (hslHue.value / 360) * rect.width,
        y: (hslSaturation.value / 100) * rect.height
      };
    }
    
    if (brightnessSlider.value) {
      const rect = brightnessSlider.value.getBoundingClientRect();
      brightnessPosition.value = (hslLightness.value / 100) * rect.width;
    }
  }
};

const updateColorWithAlpha = () => {
  if (tempColor.value.startsWith('#')) {
    const r = parseInt(tempColor.value.slice(1, 3), 16);
    const g = parseInt(tempColor.value.slice(3, 5), 16);
    const b = parseInt(tempColor.value.slice(5, 7), 16);
    tempColor.value = `rgba(${r}, ${g}, ${b}, ${alpha.value})`;
  }
};

const updateColorFromHSL = () => {
  // 更新临时颜色值
  tempColor.value = `hsl(${hslHue.value}, ${hslSaturation.value}%, ${hslLightness.value}%)`;
  
  // 计算RGB值从HSL
  const hue = hslHue.value;
  const saturation = hslSaturation.value;
  const lightness = hslLightness.value;
  
  const c = (1 - Math.abs(2 * lightness / 100 - 1)) * saturation / 100;
  const chromaX = c * (1 - Math.abs((hue / 60) % 2 - 1));
  const m = lightness / 100 - c / 2;
  let r = 0, g = 0, b = 0;
  
  if (0 <= hue && hue < 60) {
    r = c; g = chromaX; b = 0;
  } else if (60 <= hue && hue < 120) {
    r = chromaX; g = c; b = 0;
  } else if (120 <= hue && hue < 180) {
    r = 0; g = c; b = chromaX;
  } else if (180 <= hue && hue < 240) {
    r = 0; g = chromaX; b = c;
  } else if (240 <= hue && hue < 300) {
    r = chromaX; g = 0; b = c;
  } else if (300 <= hue && hue < 360) {
    r = c; g = 0; b = chromaX;
  }
  
  rgbRed.value = Math.round((r + m) * 255);
  rgbGreen.value = Math.round((g + m) * 255);
  rgbBlue.value = Math.round((b + m) * 255);
  
  // 计算HEX值从RGB
  const hexR = rgbRed.value.toString(16).padStart(2, '0');
  const hexG = rgbGreen.value.toString(16).padStart(2, '0');
  const hexB = rgbBlue.value.toString(16).padStart(2, '0');
  hexColor.value = `#${hexR}${hexG}${hexB}`;
  
  // 更新颜色轮和亮度滑块的位置
  if (colorWheel.value) {
    const rect = colorWheel.value.getBoundingClientRect();
    huePosition.value = {
      x: (hue / 360) * rect.width,
      y: (saturation / 100) * rect.height
    };
  }
  
  if (brightnessSlider.value) {
    const rect = brightnessSlider.value.getBoundingClientRect();
    brightnessPosition.value = (lightness / 100) * rect.width;
  }
};

const updateColorFromRGB = () => {
  // 更新临时颜色值
  tempColor.value = `rgb(${rgbRed.value}, ${rgbGreen.value}, ${rgbBlue.value})`;
  
  // 计算HSL值从RGB
  const r = rgbRed.value / 255;
  const g = rgbGreen.value / 255;
  const b = rgbBlue.value / 255;
  
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let hue = 0;
  let saturation = 0;
  const lightness = (max + min) / 2;
  
  if (max !== min) {
    const delta = max - min;
    saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    
    switch (max) {
      case r: hue = (g - b) / delta + (g < b ? 6 : 0); break;
      case g: hue = (b - r) / delta + 2; break;
      case b: hue = (r - g) / delta + 4; break;
    }
    
    hue *= 60;
  }
  
  hslHue.value = Math.round(hue);
  hslSaturation.value = Math.round(saturation * 100);
  hslLightness.value = Math.round(lightness * 100);
  
  // 计算HEX值从RGB
  const hexR = rgbRed.value.toString(16).padStart(2, '0');
  const hexG = rgbGreen.value.toString(16).padStart(2, '0');
  const hexB = rgbBlue.value.toString(16).padStart(2, '0');
  hexColor.value = `#${hexR}${hexG}${hexB}`;
  
  // 更新颜色轮和亮度滑块的位置
  if (colorWheel.value) {
    const rect = colorWheel.value.getBoundingClientRect();
    huePosition.value = {
      x: (hslHue.value / 360) * rect.width,
      y: (hslSaturation.value / 100) * rect.height
    };
  }
  
  if (brightnessSlider.value) {
    const rect = brightnessSlider.value.getBoundingClientRect();
    brightnessPosition.value = (hslLightness.value / 100) * rect.width;
  }
};

const updateLinearGradient = () => {
  tempColor.value = linearGradient.value;
};

const updateRadialGradient = () => {
  tempColor.value = radialGradient.value;
};

const addLinearStop = () => {
  linearGradientStops.value.push({ 
    color: '#ffffff', 
    position: linearGradientStops.value.length * 50 
  });
  updateLinearGradient();
};

const removeLinearStop = (index: number) => {
  if (linearGradientStops.value.length > 2) {
    linearGradientStops.value.splice(index, 1);
    updateLinearGradient();
  }
};

const addRadialStop = () => {
  radialGradientStops.value.push({ 
    color: '#ffffff', 
    position: radialGradientStops.value.length * 50 
  });
  updateRadialGradient();
};

const removeRadialStop = (index: number) => {
  if (radialGradientStops.value.length > 2) {
    radialGradientStops.value.splice(index, 1);
    updateRadialGradient();
  }
};

const confirmColorSelection = () => {
  currentColor.value = tempColor.value;
  emit('update:modelValue', tempColor.value);
  console.log('确认选择的颜色/图案：', tempColor.value);
  isOpen.value = false;
  document.removeEventListener('mousedown', handleClickOutside);
};

const cancelColorSelection = () => {
  tempColor.value = currentColor.value;
  isOpen.value = false;
  document.removeEventListener('mousedown', handleClickOutside);
};

// 触发文件上传
const triggerFileUpload = () => {
  if (fileInput.value) {
    fileInput.value.click();
  }
};

// 处理文件上传
const handleFileUpload = (event) => {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const imageUrl = e.target.result;
      selectedPattern.value = `url(${imageUrl})`;
      tempColor.value = `url(${imageUrl})`;
    };
    reader.readAsDataURL(file);
  }
};

// Watchers
watch(() => props.modelValue, (newValue) => {
  currentColor.value = newValue;
  tempColor.value = newValue;
  hexColor.value = newValue;
});

// 监听颜色模式变化，更新临时颜色值
watch(selectedMode, (newMode) => {
  switch (newMode) {
    case 'solid':
      // 保持当前颜色不变
      break;
    case 'linear':
      tempColor.value = linearGradient.value;
      break;
    case 'radial':
      tempColor.value = radialGradient.value;
      break;
    case 'pattern':
      tempColor.value = selectedPattern.value;
      break;
  }
});

// 监听选中的图案变化，更新临时颜色值
watch(selectedPattern, (newPattern) => {
  if (selectedMode.value === 'pattern') {
    tempColor.value = newPattern;
    console.log('图案更新为：', newPattern);
  }
});

// Lifecycle hooks
onMounted(() => {
  hexColor.value = currentColor.value;
});

onUnmounted(() => {
  document.removeEventListener('mousedown', handleClickOutside);
});
</script>

<style scoped lang="scss">
.color-picker-container {
  position: relative;
  display: inline-block;
}

.color-preview {
  width: 120px;
  height: 36px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: all 0.3s ease;

  &:hover {
    border-color: #3b82f6;
    transform: translateY(-1px);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  }

  .color-value {
    position: absolute;
    bottom: 2px;
    right: 6px;
    font-size: 10px;
    color: #ffffff;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
    background: rgba(0, 0, 0, 0.3);
    padding: 1px 4px;
    border-radius: 2px;
  }
}

.color-picker-panel {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 8px;
  width: 300px;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  z-index: 10000;
  padding: 16px;
  /* 确保面板不会超出屏幕范围 */
  max-width: calc(100vw - 20px);
  max-height: calc(100vh - 20px);
  overflow: auto;
  /* 调整位置，确保完整显示 */
  transform: translateX(0);
  left: 0;
  right: auto;
  /* 添加媒体查询，确保在小屏幕上也能完整显示 */
  @media (max-width: 768px) {
    width: 100%;
    max-width: 280px;
  }
}

.color-mode-tabs {
  display: flex;
  margin-bottom: 16px;
  border-bottom: 1px solid #e5e7eb;

  .mode-tab {
    flex: 1;
    padding: 8px 12px;
    background: none;
    border: none;
    border-bottom: 2px solid transparent;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
    color: #6b7280;
    transition: all 0.3s ease;

    &:hover {
      color: #3b82f6;
    }

    &.active {
      color: #3b82f6;
      border-bottom-color: #3b82f6;
    }
  }
}

.solid-color-mode {
  .color-wheel-container {
    margin-bottom: 16px;

    .color-wheel {
      width: 200px;
      height: 200px;
      background: conic-gradient(
        red, yellow, lime, aqua, blue, magenta, red
      );
      border-radius: 50%;
      position: relative;
      cursor: crosshair;
      margin: 0 auto;

      .color-wheel-pointer {
        position: absolute;
        width: 12px;
        height: 12px;
        border: 2px solid #ffffff;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
      }
    }
  }

  .brightness-slider-container {
    margin-bottom: 16px;

    .brightness-slider {
      width: 100%;
      height: 20px;
      background: linear-gradient(to right, #000000, #ffffff);
      border-radius: 10px;
      position: relative;
      cursor: pointer;

      .brightness-slider-pointer {
        position: absolute;
        top: -5px;
        width: 30px;
        height: 30px;
        border: 2px solid #ffffff;
        border-radius: 50%;
        background: #3b82f6;
        transform: translateX(-50%);
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
      }
    }
  }

  .color-value-inputs {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 16px;

    .color-value-input,
    .alpha-value-input {
      padding: 8px 12px;
      border: 1px solid #e5e7eb;
      border-radius: 4px;
      font-size: 14px;

      &:focus {
        outline: none;
        border-color: #3b82f6;
        box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
      }
    }

    .hsl-inputs {
      display: flex;
      gap: 8px;

      .hsl-input {
        flex: 1;
        padding: 8px 12px;
        border: 1px solid #e5e7eb;
        border-radius: 4px;
        font-size: 14px;
        text-align: center;

        &:focus {
          outline: none;
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }
      }
    }

    .rgb-inputs {
      display: flex;
      gap: 8px;

      .rgb-input {
        flex: 1;
        padding: 8px 12px;
        border: 1px solid #e5e7eb;
        border-radius: 4px;
        font-size: 14px;
        text-align: center;

        &:focus {
          outline: none;
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }
      }
    }
  }
}

.gradient-mode {
  .gradient-preview {
    width: 100%;
    height: 80px;
    border: 1px solid #e5e7eb;
    border-radius: 4px;
    margin-bottom: 16px;
  }

  .gradient-controls {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;

    input[type="range"] {
      flex: 1;
    }

    .angle-value {
      font-size: 14px;
      color: #6b7280;
      min-width: 40px;
    }
  }

  .gradient-stops {
    margin-bottom: 16px;

    .gradient-stop {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;

      input[type="color"] {
        width: 40px;
        height: 30px;
        border: 1px solid #e5e7eb;
        border-radius: 4px;
        cursor: pointer;
      }

      input[type="range"] {
        flex: 1;
      }

      .remove-stop-btn {
        width: 24px;
        height: 24px;
        border: none;
        background: #ef4444;
        color: #ffffff;
        border-radius: 4px;
        cursor: pointer;
        font-size: 16px;
        display: flex;
        align-items: center;
        justify-content: center;

        &:hover {
          background: #dc2626;
        }
      }
    }

    .add-stop-btn {
      width: 100%;
      padding: 8px 12px;
      border: 1px dashed #e5e7eb;
      border-radius: 4px;
      background: #f9fafb;
      color: #6b7280;
      cursor: pointer;
      font-size: 14px;

      &:hover {
        border-color: #3b82f6;
        color: #3b82f6;
      }
    }
  }
}

.pattern-mode {
  .pattern-preview {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    margin-bottom: 16px;

    .pattern-item {
      border: 1px solid #e5e7eb;
      border-radius: 4px;
      padding: 8px;
      cursor: pointer;
      transition: all 0.3s ease;

      &:hover {
        border-color: #3b82f6;
        transform: translateY(-1px);
      }

      &.active {
        border-color: #3b82f6;
        background: #eff6ff;
      }

      &.upload {
        border: 1px dashed #e5e7eb;
        background: #f9fafb;

        &:hover {
          border-color: #3b82f6;
          background: #eff6ff;
        }
      }

      .pattern-swatch {
        width: 100%;
        height: 60px;
        border-radius: 4px;
        margin-bottom: 8px;

        &.upload-swatch {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: #f9fafb;

          .upload-icon {
            font-size: 24px;
            color: #9ca3af;
            margin-bottom: 4px;
          }

          .upload-text {
            font-size: 12px;
            color: #6b7280;
          }
        }
      }

      .pattern-name {
        font-size: 12px;
        color: #6b7280;
        text-align: center;
      }
    }
  }
}

.color-picker-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;

  .action-btn {
    padding: 8px 16px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
    transition: all 0.3s ease;

    &.cancel {
      background: #f9fafb;
      color: #6b7280;

      &:hover {
        background: #f3f4f6;
      }
    }

    &.confirm {
      background: #3b82f6;
      color: #ffffff;

      &:hover {
        background: #2563eb;
      }
    }
  }
}
</style>