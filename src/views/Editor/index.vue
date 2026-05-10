<template>
  <div class="editor-container">
    <!-- 头部组件 -->
    <EditorHeader
        :canvas-scale="canvasScale"
        :can-undo="canUndo"
        :can-redo="canRedo"
        @trigger-image-upload="triggerImageUpload"
        @import-psd="importPSD"
        @import-json="importJSON"
        @export-json="exportJSON"
        @handle-undo="handleUndo"
        @handle-redo="handleRedo"
        @set-canvas-scale="setCanvasScale"
        @toggle-preview="togglePreview"
        @save-work="saveWork"
        @export-as-png="exportAsPng"
    />

    <!-- 主体区域 -->
    <div class="editor-main">
      <!-- 左侧导航 -->
      <LeftNav
          :active-tab="activeLeftTab"
          @update:active-left-tab="(tab) => activeLeftTab = tab"
      />

      <!-- 左侧内容区 -->
      <LeftContent
          :active-tab="activeLeftTab"
          :template-search="templateSearch"
          :template-tab="templateTab"
          :filtered-templates="filteredTemplates"
          :art-fonts="artFonts"
          :material-tab="materialTab"
          :current-materials="currentMaterials"
          :image-search="imageSearch"
          :filtered-images="filteredImages"
          :backgrounds="backgrounds"
          :qr-content="qrContent"
          :barcode-content="barcodeContent"
          :ai-prompt="aiPrompt"
          :my-works="myWorks"
          @filter-templates="filterTemplates"
          @change-template-tab="(tab) => templateTab = tab"
          @load-template="loadTemplate"
          @add-normal-text="addNormalText"
          @add-art-text="addArtText"
          @add-element="addElement"
          @change-material-tab="(tab) => materialTab.value = tab"
          @add-material="addMaterial"
          @filter-images="(val) => {
            if (typeof val === 'string') {
              imageSearch.value = val
            } else if (val && typeof val === 'object') {
              // 处理可能的事件对象
              imageSearch.value = val.target?.value || ''
            } else {
              imageSearch.value = ''
            }
            console.log('筛选图片关键词：', imageSearch.value)
          }"
          @add-image-to-canvas="addImageToCanvas"
          @handle-local-image-upload="handleLocalImageUpload"
          @set-canvas-background="setCanvasBackground"
          @generate-qr-code="generateQRCode"
          @generate-barcode="generateBarcode"
          @ai-generate-text="aiGenerateText"
          @ai-generate-image="aiGenerateImage"
          @ai-layout="aiLayout"
          @open-work="openWork"
          @delete-work="deleteWork"
      />

      <!-- 画布区域 -->
      <EditorCanvas
          ref="canvasWrapperRef"
          :canvas="canvas"
          :active-object="activeObject"
          :canvas-scale="canvasScale"
          :ruler-cursor="rulerCursor"
          :context-menu="contextMenu"
          :canvas-size="originalCanvasSize"
          :layers="layers"
          :is-canvas-inited="isCanvasInited"
          @update-ruler-cursor="updateRulerCursor"
          @clear-ruler-cursor="clearRulerCursor"
          @hide-context-menu="hideContextMenu"
          @show-context-menu="showContextMenu"
          @handle-context-menu="handleContextMenu"
          @bring-to-front-by-active="bringToFrontByActive"
          @bring-forward-by-active="bringForwardByActive"
          @send-backwards-by-active="sendBackwardsByActive"
          @send-to-back-by-active="sendToBackByActive"
          @delete-by-active="deleteByActive"
          @update-canvas-scale="updateCanvasScale"
          @update-active-object="updateActiveObject"
      />

      <!-- 右侧面板 -->
      <RightContent
          :active-right-tab="activeRightTab"
          :layers="layers"
          :active-layer-id="activeLayerId"
          :canvas-config="canvasConfig"
          :is-canvas-visible="isCanvasVisible"
          @update:isCanvasVisible="handleCanvasVisibleChange"
          @update:active-right-tab="(tab) => activeRightTab = tab"
          @select-layer="handleSelectLayer"
          @layer-move-up="handleLayerMoveUp"
          @layer-move-down="handleLayerMoveDown"
          @layer-bring-to-front="handleLayerBringToFront"
          @layer-send-to-back="handleLayerSendToBack"
          @toggle-layer-visible="handleToggleLayerVisible"
          @rename-layer="handleRenameLayer"
          @delete-layer="handleDeleteLayer"
          @set-canvas-size="handleSetCanvasSize"
          @set-canvas-bg="handleSetCanvasBg"
          @select-canvas-bg-image="handleSelectCanvasBgImage"
          @toggle-canvas-visible="handleToggleCanvasVisible"
          @save-canvas-config="handleSaveCanvasConfig"
          @reset-canvas="handleResetCanvas"
          @update-element-prop="handleUpdateElementProp"
          @toggle-element-lock="handleToggleElementLock"
          @element-center="handleElementCenter"
          @element-reset="handleElementReset"
      />
    </div>

    <!-- 预览弹窗 -->
    <PreviewModal
        :visible="previewVisible"
        :preview-img="previewImg"
        @close="togglePreview"
    />

    <!-- 隐藏的本地图片上传输入框 -->
    <input
        type="file"
        id="localImageUpload"
        ref="localImageUploadRef"
        accept="image/png,image/jpg,image/jpeg,image/gif"
        style="display: none"
        @change="handleLocalImageUpload"
    />
    <!-- 二维码/条形码生成临时画布（隐藏） -->
    <canvas id="qrcodeCanvas" style="display: none"></canvas>
    <canvas id="barcodeCanvas" style="display: none"></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick, computed } from 'vue'
// 第三方核心依赖
import { fabric } from 'fabric'
import QRCodeStyling from 'qr-code-styling'
import JsBarcode from 'jsbarcode'
import html2canvas from 'html2canvas'

// 引入所有拆分后的子组件
import EditorHeader from '@/components/header/EditorHeader.vue'
import LeftNav from '@/components/left-nav/LeftNav.vue'
import LeftContent from '@/components/left-content/LeftContent.vue'
import EditorCanvas from '@/components/canvas/EditorCanvas.vue'
import RightContent from '@/components/right-content/RightContent.vue'
import PreviewModal from '@/components/preview/PreviewModal.vue'
import { debounce } from 'lodash'; // 或自定义防抖函数
const debouncedInitCanvas = debounce(() => {
  if (isCanvasVisible.value) {
    initCanvas();
  }
}, 100);

// ---------------- 核心DOM引用 ----------------
const canvasWrapperRef = ref(null) // 画布容器ref
const localImageUploadRef = ref(null) // 本地图片上传ref
// Fabric画布实例（全局核心）
let canvas = null
// 画布容器DOM（用于居中/标尺计算）
let canvasContainer = null

// ---------------- 全局核心状态（所有子组件共享） ----------------
// ---------------- 全局核心状态（新增） ----------------
const isCanvasInited = ref(false); // 画布初始化完成标识
// 左侧/右侧标签激活状态
const activeLeftTab = ref('template')
const activeRightTab = ref('layers') // 右侧激活标签：layers/settings
const canvasConfig = ref({ // 画布配置（透传设置面板）
  width: 800,
  height: 600,
  bgColor: '#FFFFFF',
  visible: true
})
const activeElement = ref(null) // 选中的元素详情（Fabric对象简化版）
// 选中的画布元素
const activeObject = ref(null)
// 画布缩放比例（百分比）
const canvasScale = ref(100)
// 撤销/重做栈
const undoStack = ref([])
const redoStack = ref([])
const canUndo = ref(false)
const canRedo = ref(false)
// 原始画布尺寸（可通过模板修改）
const originalCanvasSize = ref({ width: 800, height: 600 })
// 标尺相关状态
const rulerSize = ref(28)
const rulerCursor = ref({ pos: { x: -1, y: -1 }, coord: { x: 0, y: 0 } })
const rulerConfig = ref({
  stepMap: [
    { zoomMax: 0.5, mainStep: 500, subStep: 50, megaStep: 1000 },
    { zoomMax: 1.0, mainStep: 100, subStep: 20, megaStep: 500 },
    { zoomMax: 1.5, mainStep: 200, subStep: 50, megaStep: 1000 },
    { zoomMax: Infinity, mainStep: 400, subStep: 100, megaStep: 2000 }
  ],
  megaColor: '#D92121',
  mainColor: '#333333',
  subColor: '#AAAAAA',
  bgColor: '#F5F5F5',
  cursorTipColor: '#FF4400',
  cursorTipBorder: '#FFFFFF',
  labelOffset: 3
})
const horizontalRuler = ref(null)
const verticalRuler = ref(null)
// 右键菜单状态
const contextMenu = ref({ visible: false, x: 0, y: 0, targetObj: null })
// 图层拖拽相关
const isDraggingLayer = ref(false)
const dragStartIndex = ref(-1)
const activeLayerId = ref('background') // 选中的图层ID
// 声明画布可见性的响应式属性，与RightContent.vue保持逻辑一致
const isCanvasVisible = ref(true);
// 预览弹窗
const previewVisible = ref(false)
const previewImg = ref('')

// ---------------- 左侧面板各模块静态数据 ----------------
// 模板模块
const templateSearch = ref('')
const templateTab = ref('all')
const templates = ref([
  {
    id: 1,
    name: '立夏主题海报',
    thumbnail: 'https://picsum.photos/seed/lx1/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#fef6f0',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '立夏', fontSize: 72, fill: '#e63946', fontFamily: 'KaiTi', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '万物并秀 初见天地', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 2,
    name: '端午节日贺卡',
    thumbnail: 'https://picsum.photos/seed/dw2/200/280',
    isVip: true,
    width: 600,
    height: 800,
    bgColor: '#e8f4f8',
    elements: [
      { type: 'image', left: 50, top: 50, url: 'https://picsum.photos/seed/dragon/150/150' },
      { type: 'i-text', left: 300, top: 100, text: '端午安康', fontSize: 48, fill: '#023e8a', originX: 'center' }
    ]
  },
  {
    id: 3,
    name: '年终狂欢促销',
    thumbnail: 'https://picsum.photos/seed/nz3/200/280',
    isVip: false,
    width: 800,
    height: 450,
    bgColor: '#fff2f2',
    elements: [
      { type: 'rect', left: 0, top: 0, width: 800, height: 450, fill: '#ff4d6d', opacity: 0.1 },
      { type: 'i-text', left: 400, top: 200, text: '年终狂欢 12.12', fontSize: 64, fill: '#d00000', originX: 'center' }
    ]
  },
  {
    id: 4,
    name: '春节祝福海报',
    thumbnail: 'https://picsum.photos/seed/cj4/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#ffebcc',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '新年快乐', fontSize: 72, fill: '#d00000', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '万事如意 阖家幸福', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 5,
    name: '情人节海报',
    thumbnail: 'https://picsum.photos/seed/qjr5/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#ffe6e6',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '情人节快乐', fontSize: 64, fill: '#e63946', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '爱你每一天', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 6,
    name: '中秋节海报',
    thumbnail: 'https://picsum.photos/seed/zqj6/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#f0f8ff',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '中秋快乐', fontSize: 72, fill: '#ff6b35', fontFamily: 'KaiTi', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '月圆人团圆', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 7,
    name: '国庆节海报',
    thumbnail: 'https://picsum.photos/seed/gjq7/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#ffe6e6',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '国庆快乐', fontSize: 72, fill: '#d00000', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '祖国繁荣昌盛', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 8,
    name: '圣诞节海报',
    thumbnail: 'https://picsum.photos/seed/sdj8/200/280',
    isVip: true,
    width: 800,
    height: 600,
    bgColor: '#f0f8ff',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: 'Merry Christmas', fontSize: 64, fill: '#d00000', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: 'Happy Holidays', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 9,
    name: '生日贺卡',
    thumbnail: 'https://picsum.photos/seed/sr9/200/280',
    isVip: false,
    width: 600,
    height: 800,
    bgColor: '#f0fff0',
    elements: [
      { type: 'i-text', left: 300, top: 200, text: '生日快乐', fontSize: 64, fill: '#ff6b35', originX: 'center' },
      { type: 'i-text', left: 300, top: 300, text: '愿你天天开心', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 10,
    name: '企业宣传海报',
    thumbnail: 'https://picsum.photos/seed/qy10/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#f8f9fa',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '专业服务', fontSize: 64, fill: '#023e8a', fontFamily: 'Microsoft YaHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '品质保证 值得信赖', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 11,
    name: '招聘海报',
    thumbnail: 'https://picsum.photos/seed/zp11/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#f0f8ff',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '诚聘英才', fontSize: 64, fill: '#023e8a', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '加入我们 共创未来', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 12,
    name: '产品推广海报',
    thumbnail: 'https://picsum.photos/seed/cp12/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#f8f9fa',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '新品上市', fontSize: 64, fill: '#ff6b35', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '限时优惠 不容错过', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 13,
    name: '活动宣传海报',
    thumbnail: 'https://picsum.photos/seed/hd13/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#fff2f2',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '活动预告', fontSize: 64, fill: '#e63946', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '精彩不容错过', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 14,
    name: '学校招生海报',
    thumbnail: 'https://picsum.photos/seed/zszs14/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#f0fff0',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '招生简章', fontSize: 64, fill: '#2b9348', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '欢迎加入我们', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 15,
    name: '旅游宣传海报',
    thumbnail: 'https://picsum.photos/seed/ly15/200/280',
    isVip: true,
    width: 800,
    height: 600,
    bgColor: '#e6f3ff',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '探索世界', fontSize: 64, fill: '#023e8a', fontFamily: 'Microsoft YaHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '发现美好旅程', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 16,
    name: '美食宣传海报',
    thumbnail: 'https://picsum.photos/seed/ms16/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#fff8e6',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '美食盛宴', fontSize: 64, fill: '#ff6b35', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '味蕾的享受', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 17,
    name: '健身宣传海报',
    thumbnail: 'https://picsum.photos/seed/js17/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#f0fff0',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '健康生活', fontSize: 64, fill: '#2b9348', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '从健身开始', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 18,
    name: '科技产品海报',
    thumbnail: 'https://picsum.photos/seed/kj18/200/280',
    isVip: true,
    width: 800,
    height: 600,
    bgColor: '#f8f9fa',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '科技创新', fontSize: 64, fill: '#023e8a', fontFamily: 'Microsoft YaHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '引领未来', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 19,
    name: '环保宣传海报',
    thumbnail: 'https://picsum.photos/seed/hb19/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#e6f9e6',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '保护环境', fontSize: 64, fill: '#2b9348', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '共建美好家园', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 20,
    name: '音乐节海报',
    thumbnail: 'https://picsum.photos/seed/yjy20/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#f5f0ff',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '音乐节', fontSize: 64, fill: '#7b2cbf', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '音乐的盛宴', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 21,
    name: '电影宣传海报',
    thumbnail: 'https://picsum.photos/seed/dy21/200/280',
    isVip: true,
    width: 800,
    height: 600,
    bgColor: '#1a1a2e',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '电影上映', fontSize: 64, fill: '#e63946', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '精彩不容错过', fontSize: 24, fill: '#fff', originX: 'center' }
    ]
  },
  {
    id: 22,
    name: '艺术展览海报',
    thumbnail: 'https://picsum.photos/seed/yszl22/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#f8f9fa',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '艺术展览', fontSize: 64, fill: '#7b2cbf', fontFamily: 'KaiTi', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '艺术的魅力', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 23,
    name: '瑜伽宣传海报',
    thumbnail: 'https://picsum.photos/seed/yj23/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#e6f9e6',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '瑜伽冥想', fontSize: 64, fill: '#2b9348', fontFamily: 'KaiTi', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '身心的平衡', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 24,
    name: '咖啡宣传海报',
    thumbnail: 'https://picsum.photos/seed/kf24/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#f5e6d3',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '精品咖啡', fontSize: 64, fill: '#7b3f00', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '品味生活', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 25,
    name: '书店宣传海报',
    thumbnail: 'https://picsum.photos/seed/sd25/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#f8f9fa',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '书店', fontSize: 64, fill: '#023e8a', fontFamily: 'KaiTi', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '知识的海洋', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 26,
    name: '宠物服务海报',
    thumbnail: 'https://picsum.photos/seed/cw26/200/280',
    isVip: true,
    width: 800,
    height: 600,
    bgColor: '#f0f8ff',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '宠物服务', fontSize: 64, fill: '#023e8a', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '关爱你的宠物', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 27,
    name: '美容美发海报',
    thumbnail: 'https://picsum.photos/seed/mrmf27/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#ffe6f2',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '美容美发', fontSize: 64, fill: '#e63946', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '焕发新活力', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 28,
    name: '汽车销售海报',
    thumbnail: 'https://picsum.photos/seed/qcxs28/200/280',
    isVip: true,
    width: 800,
    height: 600,
    bgColor: '#f8f9fa',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '新车上市', fontSize: 64, fill: '#023e8a', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '驾驭未来', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 29,
    name: '房产销售海报',
    thumbnail: 'https://picsum.photos/seed/fcxx29/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#e6f3ff',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '优质房产', fontSize: 64, fill: '#023e8a', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '理想家园', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 30,
    name: '教育培训海报',
    thumbnail: 'https://picsum.photos/seed/jypx30/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#f0fff0',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '教育培训', fontSize: 64, fill: '#2b9348', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '成就未来', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 31,
    name: '保险服务海报',
    thumbnail: 'https://picsum.photos/seed/bx31/200/280',
    isVip: true,
    width: 800,
    height: 600,
    bgColor: '#f8f9fa',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '保险服务', fontSize: 64, fill: '#023e8a', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '守护您的未来', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 32,
    name: '金融投资海报',
    thumbnail: 'https://picsum.photos/seed/jr32/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#e6f3ff',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '金融投资', fontSize: 64, fill: '#023e8a', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '财富增值', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  },
  {
    id: 33,
    name: '健康医疗海报',
    thumbnail: 'https://picsum.photos/seed/jk33/200/280',
    isVip: false,
    width: 800,
    height: 600,
    bgColor: '#e6f9e6',
    elements: [
      { type: 'i-text', left: 400, top: 200, text: '健康医疗', fontSize: 64, fill: '#2b9348', fontFamily: 'SimHei', originX: 'center' },
      { type: 'i-text', left: 400, top: 300, text: '呵护您的健康', fontSize: 24, fill: '#333', originX: 'center' }
    ]
  }
])

const filteredTemplates = ref([...templates.value])

// 文字模块-艺术字体
const artFonts = ref([
  { id: 1, name: '书法体', fontFamily: 'KaiTi', color: '#FF4D29', fontWeight: 'normal', fontStyle: 'normal', previewText: '立夏' },
  { id: 2, name: '黑体加粗', fontFamily: 'SimHei', color: '#FF4D29', fontWeight: 'bold', fontStyle: 'normal', previewText: '促销活动' },
  { id: 3, name: '微软雅黑', fontFamily: 'Microsoft YaHei', color: '#1d3557', fontWeight: 'normal', fontStyle: 'normal', previewText: '企业宣传' },
  { id: 4, name: '艺术斜体', fontFamily: 'Arial', color: '#f77f00', fontWeight: 'normal', fontStyle: 'italic', previewText: 'Fashion' },
  { id: 5, name: '宋体常规', fontFamily: 'SimSun', color: '#4a4e69', fontWeight: 'normal', fontStyle: 'normal', previewText: '传统文化' },
  { id: 6, name: 'Verdana粗体', fontFamily: 'Verdana', color: '#9a8c98', fontWeight: 'bold', fontStyle: 'normal', previewText: 'Modern' },
  { id: 7, name: 'Times New Roman', fontFamily: 'Times New Roman', color: '#22223b', fontWeight: 'normal', fontStyle: 'normal', previewText: 'Classic' },
  { id: 8, name: 'Courier New', fontFamily: 'Courier New', color: '#4a4e69', fontWeight: 'normal', fontStyle: 'normal', previewText: 'Code' },
  { id: 9, name: 'Impact', fontFamily: 'Impact', color: '#c9ada7', fontWeight: 'normal', fontStyle: 'normal', previewText: 'BOLD' },
  { id: 10, name: 'Georgia斜体', fontFamily: 'Georgia', color: '#f2e9e4', fontWeight: 'normal', fontStyle: 'italic', previewText: 'Elegant' },
  { id: 11, name: 'Trebuchet MS', fontFamily: 'Trebuchet MS', color: '#9b5de5', fontWeight: 'normal', fontStyle: 'normal', previewText: 'Creative' },
  { id: 12, name: 'Comic Sans MS', fontFamily: 'Comic Sans MS', color: '#f15bb5', fontWeight: 'normal', fontStyle: 'normal', previewText: 'Fun' },
  { id: 13, name: 'Arial Black', fontFamily: 'Arial Black', color: '#fee440', fontWeight: 'bold', fontStyle: 'normal', previewText: 'Attention' },
  { id: 14, name: 'Century Gothic', fontFamily: 'Century Gothic', color: '#00bbf9', fontWeight: 'normal', fontStyle: 'normal', previewText: 'Minimal' },
  { id: 15, name: 'Franklin Gothic', fontFamily: 'Franklin Gothic Medium', color: '#00f5d4', fontWeight: 'normal', fontStyle: 'normal', previewText: 'Trendy' },
  { id: 16, name: 'Garamond', fontFamily: 'Garamond', color: '#ff9770', fontWeight: 'normal', fontStyle: 'normal', previewText: 'Vintage' },
  { id: 17, name: 'Helvetica', fontFamily: 'Helvetica', color: '#ffc6ff', fontWeight: 'normal', fontStyle: 'normal', previewText: 'Clean' },
  { id: 18, name: 'Palatino', fontFamily: 'Palatino', color: '#bde0fe', fontWeight: 'normal', fontStyle: 'normal', previewText: 'Sophisticated' },
  { id: 19, name: 'Tahoma', fontFamily: 'Tahoma', color: '#a2d2ff', fontWeight: 'normal', fontStyle: 'normal', previewText: 'Clear' },
  { id: 20, name: 'Verdana斜体', fontFamily: 'Verdana', color: '#ffafcc', fontWeight: 'normal', fontStyle: 'italic', previewText: 'Stylish' }
])

// 素材模块
const materialTab = ref('arrow')
const materials = ref({
  arrow: [
    { id: 1, name: '箭头1', type: 'arrow', thumbnail: 'https://picsum.photos/seed/arrow1/80/40', config: { points: [0, 0, 80, 0, 60, -10, 80, 0, 60, 10], fill: '#333' } },
    { id: 2, name: '箭头2', type: 'arrow', thumbnail: 'https://picsum.photos/seed/arrow2/80/40', config: { points: [0, 0, 80, 0, 70, -5, 80, 0, 70, 5], fill: '#FF4D29' } },
    { id: 3, name: '箭头3', type: 'arrow', thumbnail: 'https://picsum.photos/seed/arrow3/80/40', config: { points: [0, 0, 80, 0, 60, -15, 80, 0, 60, 15], fill: '#4CAF50' } },
    { id: 4, name: '箭头4', type: 'arrow', thumbnail: 'https://picsum.photos/seed/arrow4/80/40', config: { points: [0, 0, 80, 0, 70, -8, 80, 0, 70, 8], fill: '#2196F3' } }
  ],
  sticker: [
    { id: 5, name: '爱心贴纸', type: 'sticker', thumbnail: 'https://picsum.photos/seed/sticker1/80/80', config: { type: 'circle', radius: 40, fill: '#ffadad' } },
    { id: 6, name: '星星贴纸', type: 'sticker', thumbnail: 'https://picsum.photos/seed/sticker2/80/80', config: { type: 'star', radius: 40, points: 5, fill: '#ffd6a5' } },
    { id: 7, name: '圆形贴纸', type: 'sticker', thumbnail: 'https://picsum.photos/seed/sticker3/80/80', config: { type: 'circle', radius: 40, fill: '#caffbf' } },
    { id: 8, name: '方形贴纸', type: 'sticker', thumbnail: 'https://picsum.photos/seed/sticker4/80/80', config: { type: 'rect', width: 80, height: 80, fill: '#9bf6ff' } },
    { id: 9, name: '三角形贴纸', type: 'sticker', thumbnail: 'https://picsum.photos/seed/sticker5/80/80', config: { type: 'triangle', points: [40, 0, 80, 80, 0, 80], fill: '#bdb2ff' } },
    { id: 10, name: '菱形贴纸', type: 'sticker', thumbnail: 'https://picsum.photos/seed/sticker6/80/80', config: { type: 'diamond', points: [40, 0, 80, 40, 40, 80, 0, 40], fill: '#ffc6ff' } }
  ],
  illustration: [
    { id: 11, name: '植物插画', type: 'illustration', thumbnail: 'https://picsum.photos/seed/illu1/120/120', config: { type: 'image', url: 'https://picsum.photos/seed/plant/200/200' } },
    { id: 12, name: '动物插画', type: 'illustration', thumbnail: 'https://picsum.photos/seed/illu2/120/120', config: { type: 'image', url: 'https://picsum.photos/seed/animal/200/200' } },
    { id: 13, name: '人物插画', type: 'illustration', thumbnail: 'https://picsum.photos/seed/illu3/120/120', config: { type: 'image', url: 'https://picsum.photos/seed/person/200/200' } },
    { id: 14, name: '风景插画', type: 'illustration', thumbnail: 'https://picsum.photos/seed/illu4/120/120', config: { type: 'image', url: 'https://picsum.photos/seed/landscape/200/200' } },
    { id: 15, name: '科技插画', type: 'illustration', thumbnail: 'https://picsum.photos/seed/illu5/120/120', config: { type: 'image', url: 'https://picsum.photos/seed/tech/200/200' } },
    { id: 16, name: '食物插画', type: 'illustration', thumbnail: 'https://picsum.photos/seed/illu6/120/120', config: { type: 'image', url: 'https://picsum.photos/seed/food/200/200' } },
    { id: 17, name: '交通工具', type: 'illustration', thumbnail: 'https://picsum.photos/seed/illu7/120/120', config: { type: 'image', url: 'https://picsum.photos/seed/vehicle/200/200' } },
    { id: 18, name: '建筑插画', type: 'illustration', thumbnail: 'https://picsum.photos/seed/illu8/120/120', config: { type: 'image', url: 'https://picsum.photos/seed/building/200/200' } },
    { id: 19, name: '花卉插画', type: 'illustration', thumbnail: 'https://picsum.photos/seed/illu9/120/120', config: { type: 'image', url: 'https://picsum.photos/seed/flower/200/200' } },
    { id: 20, name: '抽象图案', type: 'illustration', thumbnail: 'https://picsum.photos/seed/illu10/120/120', config: { type: 'image', url: 'https://picsum.photos/seed/abstract/200/200' } }
  ]
})
const currentMaterials = computed(() => materials.value[materialTab.value] || [])

// 图片模块
const imageSearch = ref('')
const images = ref([
  { id: 1, name: '青山绿水自然风景', url: 'https://picsum.photos/seed/nature1/300/200', tag: '风景' },
  { id: 2, name: '科技感城市建筑夜景', url: 'https://picsum.photos/seed/tech1/300/200', tag: '科技' },
  { id: 3, name: '网红美食甜品蛋糕', url: 'https://picsum.photos/seed/food1/300/200', tag: '美食' },
  { id: 4, name: '可爱萌宠小动物猫咪', url: 'https://picsum.photos/seed/animal1/300/200', tag: '动物' },
  { id: 5, name: '海边日落晚霞风景', url: 'https://picsum.photos/seed/nature2/300/200', tag: '风景' },
  { id: 6, name: '赛博朋克科技插画', url: 'https://picsum.photos/seed/tech2/300/200', tag: '科技' }
])
const filteredImages = computed(() => {
  const rawKeywords = imageSearch.value.trim().toLowerCase()
  const keywords = rawKeywords
      .split(/\s+/)
      .filter(keyword => keyword)
      .filter((item, index, arr) => arr.indexOf(item) === index)

  if (keywords.length === 0) return images.value

  return images.value.filter(item => {
    const itemTag = item.tag.toLowerCase()
    const itemName = item.name.toLowerCase()
    return keywords.every(keyword => itemTag.includes(keyword) || itemName.includes(keyword))
  })
})

// 背景模块
const backgrounds = ref([
  { id: 1, name: '浅色纹理', url: 'https://picsum.photos/seed/bg1/800/600' },
  { id: 2, name: '渐变蓝', url: 'https://picsum.photos/seed/bg2/800/600' },
  { id: 3, name: '复古纸纹', url: 'https://picsum.photos/seed/bg3/800/600' }
])

// 工具模块-二维码/条形码
const qrContent = ref('https://www.aliyun.com')
const barcodeContent = ref('1234567890123')

// AI模块
const aiPrompt = ref('生成一张阿里橙主题的电商促销海报，包含标题、副标题、按钮元素')

// 我的作品模块
const myWorks = ref([])
// 图层数据（与画布元素一一对应）
const layers = ref([])
// 选中元素属性（与右侧设置面板双向同步）
const elementProps = ref({
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  angle: 0,
  opacity: 1,
  fill: '#000',
  stroke: '#000',
  strokeWidth: 1,
  fontSize: 24,
  text: '',
  fontFamily: 'Microsoft YaHei',
  fontWeight: 'normal',
  fontStyle: 'normal',
  textAlign: 'center',
  textDecoration: 'none',
  scaleX: 1,
  scaleY: 1
})

// ---------------- 通用工具函数 ----------------
/**
 * 生成唯一ID（用于Fabric对象/图层标识）
 */
const generateUUID = () => {
  return Date.now().toString(16) + Math.random().toString(16).substr(2, 8)
}

/**
 * 画布坐标转换（鼠标坐标 -> 画布实际坐标）
 */
const getCanvasPoint = (e) => {
  if (!canvas) return { x: 0, y: 0 }
  const point = canvas.getPointer(e)
  return { x: Math.round(point.x), y: Math.round(point.y) }
}

/**
 * 同步图层列表与画布元素（核心，图层管理基础）
 */
const reorderLayers = () => {
  if (!canvas) return
  layers.value = canvas.getObjects().map(obj => ({
    id: obj.id,
    name: obj.name || getLayerNameByType(obj.type),
    type: obj.type,
    visible: obj.visible,
    locked: obj.lockMovementX || false,
    left: obj.left,
    top: obj.top,
    // 文字样式相关属性
    fontFamily: obj.fontFamily,
    fontSize: obj.fontSize,
    fontWeight: obj.fontWeight,
    fontStyle: obj.fontStyle,
    textAlign: obj.textAlign,
    underline: obj.underline,
    lineThrough: obj.lineThrough,
    fill: obj.fill,
    stroke: obj.stroke,
    strokeWidth: obj.strokeWidth,
    lineHeight: obj.lineHeight,
    characterSpacing: obj.characterSpacing,
    text: obj.text,
    textWrap: obj.textWrap,
    overflow: obj.overflow,
    paddingTop: obj.paddingTop,
    paddingRight: obj.paddingRight,
    paddingBottom: obj.paddingBottom,
    paddingLeft: obj.paddingLeft,
    // 外阴影属性
    shadowColor: obj.shadow?.color || 'transparent',
    shadowBlur: obj.shadow?.blur || 0,
    shadowOffsetX: obj.shadow?.offsetX || 0,
    shadowOffsetY: obj.shadow?.offsetY || 0,
    // 内阴影属性
    innerShadowColor: obj.innerShadow?.color || 'transparent',
    innerShadowBlur: obj.innerShadow?.blur || 0,
    innerShadowOffsetX: obj.innerShadow?.offsetX || 0,
    innerShadowOffsetY: obj.innerShadow?.offsetY || 0
  }))
}

/**
 * 根据元素类型生成默认图层名称
 */
const getLayerNameByType = (type) => {
  const typeMap = {
    'i-text': '文字',
    'rect': '矩形',
    'circle': '圆形',
    'ellipse': '椭圆',
    'triangle': '三角形',
    'ring': '环形',
    'line': '直线',
    'arrow': '右箭头',
    'leftArrow': '左箭头',
    'upArrow': '上箭头',
    'downArrow': '下箭头',
    'doubleArrow': '双箭头',
    'dashedLine': '虚线',
    'diamond': '菱形',
    'pentagon': '五边形',
    'hexagon': '六边形',
    'star': '星形',
    'heart': '心形',
    'cloud': '云朵',
    'roundedRect': '圆角矩形',
    'parallelogram': '平行四边形',
    'trapezoid': '梯形',
    'wave': '波浪线',
    'image': '图片',
    'path': '路径',
    'group': '组合',
    'polygon': '多边形'
  }
  // 确保type是字符串
  const typeStr = typeof type === 'string' ? type : String(type)
  return typeMap[typeStr] || `元素${layers.value.length + 1}`
}

/**
 * 全局工具函数：校验并修正 CanvasTextBaseline 值
 * @param {string} value 待校验的textBaseline值
 * @returns {string} 合法的textBaseline值（默认alphabetic）
 */
const validateTextBaseline = (value) => {
  const validValues = ['top', 'hanging', 'middle', 'alphabetic', 'ideographic', 'bottom'];
  if (typeof value !== 'string' || !validValues.includes(value)) {
    console.warn(`无效的textBaseline值: ${value}，已自动修正为alphabetic`);
    return 'alphabetic';
  }
  return value;
};

/**
 * 全局工具函数：校验并修正 CanvasTextAlign 值
 * @param {string} value 待校验的textAlign值
 * @returns {string} 合法的textAlign值（默认center）
 */
const validateTextAlign = (value) => {
  const validValues = ['left', 'center', 'right', 'start', 'end'];
  if (typeof value !== 'string' || !validValues.includes(value)) {
    console.warn(`无效的textAlign值: ${value}，已自动修正为center`);
    return 'center';
  }
  return value;
};

// ---------------- 画布核心初始化 ----------------
const initCanvas = () => {
  // 等待子组件挂载完成后获取DOM
  nextTick(() => {
    try {
      if (!canvasWrapperRef.value || !canvasWrapperRef.value.canvasContainer) {
        console.error('画布容器DOM未找到')
        isCanvasInited.value = false;
        return
      }
      canvasContainer = canvasWrapperRef.value.canvasContainer
      const canvasDom = canvasWrapperRef.value.canvasRef

      // 初始化Fabric画布实例
      canvas = new fabric.Canvas(canvasDom, {
        width: originalCanvasSize.value.width,
        height: originalCanvasSize.value.height,
        preserveObjectStacking: true, // 保留对象层级
        fireRightClick: true, // 触发右键事件
        stopContextMenu: true, // 阻止浏览器默认右键菜单
        selectionColor: 'rgba(255,77,41,0.1)', // 阿里橙选框
        selectionBorderColor: '#FF4D29', // 阿里橙选框边框
        selectionLineWidth: 1,
        // 启用自由绘制（确保拖动无卡顿）
        enableRetinaScaling: false,
        hoverCursor: 'move',
        movingCursor: 'grab',
        selection: true
      })

      // 画布核心事件监听
      // 选中元素
      canvas.on('selection:created', (e) => {
        activeObject.value = e.selected[0]
        activeLayerId.value = activeObject.value?.id || ''
        syncElementProps() // 同步属性到右侧面板
      })
      // 更新选中元素
      canvas.on('selection:updated', (e) => {
        activeObject.value = e.selected[0]
        activeLayerId.value = activeObject.value?.id || ''
        syncElementProps()
      })
      // 取消选中
      canvas.on('selection:cleared', () => {
        activeObject.value = null
        activeLayerId.value = ''
        elementProps.value = {
          ...elementProps.value,
          text: '',
          left: 0,
          top: 0,
          width: 0,
          height: 0
        }
      })
      // 元素修改（移动/缩放/旋转）
      canvas.on('object:modified', () => {
        saveCanvasState() // 保存撤销状态
        syncElementProps()
        reorderLayers() // 同步图层位置
      })
      // 元素添加
      canvas.on('object:added', () => {
        saveCanvasState()
        reorderLayers()
      })
      // 元素删除
      canvas.on('object:removed', () => {
        saveCanvasState()
        reorderLayers()
      })
      // 元素拖动中（确保无报错）
      canvas.on('object:moving', (e) => {
        // 防止元素超出画布（可选，根据需求调整）
        const obj = e.target;
        obj.setCoords();
        // 可选：限制元素不超出画布边界
        // if (obj.left < 0) obj.left = 0;
        // if (obj.top < 0) obj.top = 0;
        syncElementProps() // 实时更新位置
      })
      // 元素缩放中（确保比例正常）
      canvas.on('object:scaling', (e) => {
        const obj = e.target;
        // 防止缩放到0
        if (obj.scaleX < 0.1) obj.scaleX = 0.1;
        if (obj.scaleY < 0.1) obj.scaleY = 0.1;
        syncElementProps() // 实时更新尺寸
      })
      // 画布视口变换（确保位置信息随画布移动而更新）
      canvas.on('viewport:transform', () => {
        console.log('画布视口变换，同步元素属性');
        syncElementProps() // 实时更新位置信息
      })

      // 初始化画布默认状态
      canvas.backgroundColor = canvasConfig.value.bgColor
      saveCanvasState() // 保存初始状态到撤销栈
      centerCanvas() // 画布居中
      loadMyWorksFromLocal() // 加载本地保存的作品
      console.log('✅ Fabric画布初始化完成');
    }catch (error) {
      console.error('画布初始化失败：', error);
      isCanvasInited.value = false;
    }
  })
}

// 组件挂载时初始化画布
watch(isCanvasVisible, (newVal) => {
  if (newVal) {
    debouncedInitCanvas();
  } else {
    clearRulerCursor(); // 不可见时清空光标
    isCanvasInited.value = false; // 重置初始化状态
  }
}, { immediate: true });

// 窗口大小变化时重新居中画布（防止拖动错位）
onMounted(() => {
  window.addEventListener('resize', centerCanvas)
})

// 组件销毁标志
let isComponentDestroyed = false;

// ---------------- 撤销/重做功能 ----------------
/**
 * 保存画布状态到撤销栈
 */
const saveCanvasState = () => {
  if (!canvas) return
  try {
    const state = JSON.stringify(canvas)
    undoStack.value.push(state)
    // 限制撤销栈最大长度（防止内存溢出）
    if (undoStack.value.length > 50) undoStack.value.shift()
    redoStack.value = [] // 新增操作清空重做栈
    // 更新撤销/重做按钮状态
    canUndo.value = undoStack.value.length > 1
    canRedo.value = false
  } catch (e) {
    console.warn('❌ 保存画布状态失败：', e)
  }
}

/**
 * 撤销操作
 */
const handleUndo = () => {
  if (undoStack.value.length <= 1) return
  try {
    const currentState = undoStack.value.pop()
    redoStack.value.push(currentState)
    const prevState = undoStack.value[undoStack.value.length - 1]
    // 加载历史状态
    canvas.loadFromJSON(prevState, () => {
      canvas.renderAll()
      reorderLayers()
      centerCanvas()
    })
    canUndo.value = undoStack.value.length > 1
    canRedo.value = redoStack.value.length > 0
  } catch (e) {
    console.warn('❌ 撤销操作失败：', e)
  }
}

/**
 * 重做操作
 */
const handleRedo = () => {
  if (redoStack.value.length === 0) return
  try {
    const nextState = redoStack.value.pop()
    undoStack.value.push(nextState)
    canvas.loadFromJSON(nextState, () => {
      canvas.renderAll()
      reorderLayers()
      centerCanvas()
    })
    canUndo.value = undoStack.value.length > 1
    canRedo.value = redoStack.value.length > 0
  } catch (e) {
    console.warn('❌ 重做操作失败：', e)
  }
}

// ---------------- 画布缩放/居中 ----------------
/**
 * 设置画布缩放比例
 * @param {Number} scale 缩放百分比（50/75/100/150/200）
 */
const setCanvasScale = (scale) => {
  if (!canvas) return
  canvasScale.value = scale
  const zoom = scale / 100
  canvas.setZoom(zoom)
  centerCanvas() // 缩放后重新居中
}

/**
 * 画布居中显示（适配容器/窗口大小）
 */
const centerCanvas = () => {
  if (!canvas || !canvasContainer) return;

  try {
    const zoom = canvas.getZoom() || 1;
    // 容器尺寸兜底（避免容器未渲染导致的0值）
    const containerWidth = canvasContainer.clientWidth || 800;
    const containerHeight = canvasContainer.clientHeight || 600;
    // 画布显示尺寸
    const canvasDisplayWidth = canvas.width * zoom;
    const canvasDisplayHeight = canvas.height * zoom;
    // 居中偏移（确保数值合法）
    const offsetX = Math.max(0, (containerWidth - canvasDisplayWidth) / 2);
    const offsetY = Math.max(0, (containerHeight - canvasDisplayHeight) / 2);

    // 安全设置视口变换
    if (isFinite(offsetX) && isFinite(offsetY)) {
      canvas.setViewportTransform([zoom, 0, 0, zoom, offsetX, offsetY]);
    }
  } catch (e) {
    console.warn('❌ 画布居中失败：', e);
  }
}

/**
 * 更新标尺光标坐标（核心重构，解决null引用和事件合法性问题）
 * @param {Event} e 鼠标移动事件
 */
const updateRulerCursor = (e) => {
  // 增加额外的安全检查，确保组件未销毁
  if (isComponentDestroyed) {
    console.warn('组件已销毁，跳过更新标尺光标');
    return;
  }
  
  if (!rulerCursor || typeof rulerCursor !== 'object') {
    console.warn('rulerCursor不存在，跳过更新');
    return;
  }
  
  // 1. 校验事件对象合法性（必须有clientX/clientY）
  if (!e || typeof e.clientX !== 'number' || typeof e.clientY !== 'number') {
    console.warn('无效的鼠标事件对象，跳过标尺光标更新');
    clearRulerCursor();
    return;
  }

  // 2. 校验画布和容器是否初始化完成
  if (!canvas || !canvasContainer) {
    console.warn('画布/容器未初始化，跳过标尺光标更新');
    clearRulerCursor();
    return;
  }

  // 3. 安全检查：确保rulerCursor是有效的响应式对象
  if (!('value' in rulerCursor)) {
    console.warn('rulerCursor不是有效的响应式对象，跳过更新');
    return;
  }

  try {
    // 4. 安全获取容器位置（增加DOM属性校验）
    const rect = canvasContainer.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      clearRulerCursor();
      return;
    }

    // 5. 安全获取缩放和视口参数（增加兜底值）
    const zoom = canvas.getZoom() || 1; // 缩放比例兜底100%
    const viewportTransform = canvas.viewportTransform || [1, 0, 0, 1, 0, 0]; // 视口矩阵兜底默认值
    const [, , , , viewportX = 0, viewportY = 0] = viewportTransform;

    // 6. 计算坐标（防止NaN/Infinity）
    const rawX = (e.clientX - rect.left - viewportX) / zoom;
    const rawY = (e.clientY - rect.top - viewportY) / zoom;
    const x = isFinite(rawX) ? Math.round(rawX * 10) / 10 : 0;
    const y = isFinite(rawY) ? Math.round(rawY * 10) / 10 : 0;

    // 7. 尝试安全设置值，避免Vue响应式系统错误
    try {
      // 再次检查rulerCursor是否仍然有效
      if (rulerCursor && typeof rulerCursor === 'object' && 'value' in rulerCursor) {
        rulerCursor.value = {
          pos: {
            x: Math.round(e.clientX - rect.left),
            y: Math.round(e.clientY - rect.top)
          },
          coord: { x, y }
        };
      }
    } catch (innerError) {
      console.warn('设置标尺光标值失败（可能组件已销毁）：', innerError);
      // 避免再次尝试，防止无限循环
    }
  } catch (error) {
    console.error('更新标尺光标坐标失败：', error);
    // 出错时尝试清空，但不强制，避免递归错误
    try {
      clearRulerCursor();
    } catch (clearError) {
      console.warn('清空标尺光标失败：', clearError);
    }
  }
}

/**
 * 清除标尺光标（增加异常保护）
 */
const clearRulerCursor = () => {
  // 增加额外的安全检查，确保组件未销毁
  if (isComponentDestroyed) {
    console.warn('组件已销毁，跳过清空标尺光标');
    return;
  }
  
  if (!rulerCursor || typeof rulerCursor !== 'object') {
    console.warn('rulerCursor不存在，跳过清空');
    return;
  }
  
  try {
    // 安全检查：确保rulerCursor是有效的响应式对象
    if ('value' in rulerCursor) {
      // 尝试安全设置值，避免Vue响应式系统错误
      try {
        rulerCursor.value = { pos: { x: -1, y: -1 }, coord: { x: 0, y: 0 } };
      } catch (innerError) {
        console.warn('设置标尺光标值失败（可能组件已销毁）：', innerError);
        // 避免再次尝试，防止无限循环
      }
    }
  } catch (error) {
    console.error('清除标尺光标失败：', error);
  }
}

// ---------------- 右键菜单相关逻辑 ----------------
/**
 * 隐藏右键菜单
 */
const hideContextMenu = () => {
  contextMenu.value = { visible: false, x: 0, y: 0, targetObj: null }
}

/**
 * 显示右键菜单
 * @param {Object} params {x, y, targetObj}
 */
const showContextMenu = (params) => {
  contextMenu.value = {
    visible: true,
    x: params.x,
    y: params.y,
    targetObj: params.targetObj
  }
  activeObject.value = params.targetObj
  activeLayerId.value = params.targetObj?.id || ''
}

/**
 * 处理右键菜单点击事件
 * @param {String} action 操作类型：bringToFront/bringForward/sendBackwards/sendToBack/delete
 */
const handleContextMenu = (action) => {
  if (!activeObject.value) return
  switch (action) {
    case 'bringToFront':
      bringToFrontByActive()
      break
    case 'bringForward':
      bringForwardByActive()
      break
    case 'sendBackwards':
      sendBackwardsByActive()
      break
    case 'sendToBack':
      sendToBackByActive()
      break
    case 'delete':
      deleteByActive()
      break
    default:
      break
  }
  hideContextMenu()
}

// ---------------- 图层层级调整 ----------------
/**
 * 置顶选中元素
 */
const bringToFrontByActive = () => {
  if (!activeObject.value) return
  canvas.bringToFront(activeObject.value)
  canvas.renderAll()
  reorderLayers()
  saveCanvasState()
}

/**
 * 上移一层选中元素
 */
const bringForwardByActive = () => {
  if (!canvas || !activeObject.value) return
  canvas.bringForward(activeObject.value)
  canvas.renderAll()
  reorderLayers()
  saveCanvasState()
}

/**
 * 下移一层选中元素
 */
const sendBackwardsByActive = () => {
  if (!canvas || !activeObject.value) return
  canvas.sendBackwards(activeObject.value)
  canvas.renderAll()
  reorderLayers()
  saveCanvasState()
}

/**
 * 置底选中元素
 */
const sendToBackByActive = () => {
  if (!activeObject.value) return
  canvas.sendToBack(activeObject.value)
  canvas.renderAll()
  reorderLayers()
  saveCanvasState()
}

/**
 * 删除选中元素
 */
const deleteByActive = () => {
  if (!activeObject.value) return
  canvas.remove(activeObject.value)
  activeObject.value = null
  activeLayerId.value = ''
  canvas.renderAll()
  reorderLayers()
  saveCanvasState()
}

// ---------------- 画布缩放/居中 ----------------
/**
 * 处理子组件触发的画布缩放更新
 * @param {Number} scale 缩放百分比（50/75/100/150/200）
 */
const updateCanvasScale = (scale) => {
  // 校验缩放值合法性，防止非法值导致画布异常
  const validScales = [50, 75, 100, 150, 200];
  const targetScale = validScales.includes(scale) ? scale : 100;

  // 复用原有缩放逻辑，保证一致性
  setCanvasScale(targetScale);
  console.log(`画布缩放已更新为 ${targetScale}%`);
}

// ---------------- 选中对象更新 ----------------
/**
 * 处理子组件触发的选中对象更新
 * @param {fabric.Object} obj Fabric画布对象
 */
const updateActiveObject = (obj) => {
  if (!canvas) {
    console.warn('画布未初始化，无法更新选中对象');
    return;
  }

  try {
    // 检查canvas对象的有效性
    if (typeof canvas.setActiveObject !== 'function' || typeof canvas.renderAll !== 'function') {
      console.warn('画布对象无效，无法更新选中对象');
      return;
    }

    // 检查obj参数的有效性
    if (obj && (typeof obj !== 'object' || obj === null)) {
      console.warn('无效的对象参数，无法更新选中对象');
      // 兜底处理
      activeObject.value = null;
      activeLayerId.value = '';
      if (typeof canvas.discardActiveObject === 'function') {
        canvas.discardActiveObject();
      }
      canvas.renderAll();
      return;
    }

    // 更新核心状态
    activeObject.value = obj;
    activeLayerId.value = obj?.id || '';

    // 同步选中状态到Fabric画布
    if (obj) {
      canvas.setActiveObject(obj);
    } else {
      if (typeof canvas.discardActiveObject === 'function') {
        canvas.discardActiveObject();
      }
    }

    // 同步属性到右侧面板
    syncElementProps();

    // 重新渲染画布
    canvas.renderAll();
    console.log(`选中对象已更新：${obj?.name || '无'}`);
  } catch (error) {
    console.error('更新选中对象失败：', error);
    // 兜底处理，避免状态污染
    activeObject.value = null;
    activeLayerId.value = '';
    if (typeof canvas.discardActiveObject === 'function') {
      canvas.discardActiveObject();
    }
    try {
      canvas.renderAll();
    } catch (e) {
      console.warn('渲染画布失败（已忽略）：', e);
    }
  }
}

// ---------------- 左侧面板事件回调 ----------------
/**
 * 模板过滤（兼容模糊搜索）
 * @param {string} search 搜索关键词
 */
const filterTemplates = (search) => {
  if (typeof search === 'string') {
    templateSearch.value = search
  }
  const searchValue = templateSearch.value.toLowerCase()
  filteredTemplates.value = templates.value.filter(item => {
    const matchSearch = item.name.toLowerCase().includes(searchValue)
    let matchVip = true
    if (templateTab.value === 'vip') {
      matchVip = item.isVip
    } else if (templateTab.value === 'free') {
      matchVip = !item.isVip
    }
    return matchSearch && matchVip
  })
}

/**
 * 加载模板
 * @param {Object} template 模板数据
 */
const loadTemplate = (template) => {
  if (!canvas || !template) {
    window.$message?.error('模板数据无效')
    return
  }
  try {
    // 清空画布原有元素
    canvas.clear()
    // 修改画布尺寸为模板尺寸
    const templateWidth = template.width || originalCanvasSize.value.width
    const templateHeight = template.height || originalCanvasSize.value.height
    originalCanvasSize.value = { width: templateWidth, height: templateHeight }
    canvas.setWidth(templateWidth)
    canvas.setHeight(templateHeight)
    // 设置模板背景
    canvas.backgroundColor = template.bgColor || '#ffffff'
    canvasConfig.value.bgColor = canvas.backgroundColor

    // 遍历模板元素并添加
    const templateElements = Array.isArray(template.elements) ? template.elements : []
    templateElements.forEach(async (ele) => {
      if (!ele || !ele.type) return

      if (ele.type === 'i-text') {
        // 添加文字元素
        const text = new fabric.IText(ele.text || '', {
          id: generateUUID(),
          name: ele.name || '模板文字',
          left: ele.left || 0,
          top: ele.top || 0,
          fontSize: ele.fontSize || 24,
          fill: ele.fill || '#333',
          fontFamily: ele.fontFamily || 'Microsoft YaHei',
          originX: ele.originX || 'left',
          originY: ele.originY || 'top'
        })
        canvas.add(text)
      } else if (ele.type === 'image' && ele.url) {
        // 添加图片元素
        fabric.Image.fromURL(ele.url, (img) => {
          img.set({
            id: generateUUID(),
            name: ele.name || '模板图片',
            left: ele.left || 0,
            top: ele.top || 0,
            scaleX: ele.scaleX || 1,
            scaleY: ele.scaleY || 1
          })
          canvas.add(img)
        }, { crossOrigin: 'anonymous' })
      } else if (ele.type === 'rect') {
        // 添加矩形元素
        const rect = new fabric.Rect({
          id: generateUUID(),
          name: ele.name || '模板矩形',
          left: ele.left || 0,
          top: ele.top || 0,
          width: ele.width || 100,
          height: ele.height || 60,
          fill: ele.fill || '#fff',
          opacity: ele.opacity || 1
        })
        canvas.add(rect)
      }
    })

    // 刷新画布/图层/状态
    canvas.renderAll()
    saveCanvasState()
    reorderLayers()
    centerCanvas()
    window.$message?.info(`✅ 模板「${template.name}」加载成功`)
  } catch (e) {
    console.error('❌ 加载模板失败：', e)
    window.$message?.error('❌ 模板加载失败，请检查模板数据')
  }
}

/**
 * 添加基础文字/艺术字
 * @param {String} type 文字类型（normal/art）
 * @param {Object} font 艺术字体配置（仅art类型需要）
 */
const addText = (type = 'normal', font = {}) => {
  // 画布未初始化直接返回
  if (!canvas) {
    console.warn('画布未初始化，无法添加文字');
    return;
  }

  const defaultText = type === 'normal' ? '请输入文字' : '艺术字';
  console.log('添加文字类型：', type, '字体配置：', font);
  // 基础配置
  const textConfig = {
    id: generateUUID(),
    name: getLayerNameByType('i-text'),
    left: canvas.width / 2,
    top: canvas.height / 2,
    text: defaultText,
    fontSize: 24,
    fill: '#FF4D29', // 阿里橙
    fontFamily: 'Microsoft YaHei',
    originX: 'center',
    originY: 'center',
    editable: true,
    textBaseline: 'alphabetic',
    textAlign: 'center'
  };

  // 艺术字配置覆盖
  if (type === 'art') {
    const safeFont = typeof font === 'object' && font !== null ? font : {};
    console.log('艺术字配置：', safeFont);
    textConfig.fontFamily = safeFont.fontFamily || textConfig.fontFamily;
    textConfig.fill = safeFont.color || textConfig.fill;
    textConfig.fontWeight = safeFont.fontWeight || 'normal';
    textConfig.fontStyle = safeFont.fontStyle || 'normal';
    textConfig.fontSize = safeFont.fontSize || 36; // 艺术字默认更大一些
    textConfig.text = safeFont.previewText || textConfig.text; // 使用预览文本作为默认内容
    textConfig.textBaseline = validateTextBaseline(safeFont.textBaseline);
    textConfig.textAlign = validateTextAlign(safeFont.textAlign);
  }
  
  console.log('最终文字配置：', textConfig);

  // 最终兜底校验
  textConfig.textBaseline = validateTextBaseline(textConfig.textBaseline);
  textConfig.textAlign = validateTextAlign(textConfig.textAlign);

  try {
    // 创建并添加文字元素
    const text = new fabric.IText(textConfig.text, textConfig);
    canvas.add(text);
    canvas.setActiveObject(text); // 自动选中
    canvas.renderAll();
    saveCanvasState();
    reorderLayers();
    console.log('文字添加成功，配置：', textConfig);
  } catch (error) {
    console.error('添加文字失败：', error);
    // 异常降级
    const fallbackConfig = {
      id: generateUUID(),
      name: getLayerNameByType('i-text'),
      left: canvas.width / 2,
      top: canvas.height / 2,
      text: defaultText,
      fontSize: 24,
      fill: '#FF4D29',
      fontFamily: 'Microsoft YaHei',
      originX: 'center',
      originY: 'center',
      editable: true,
      textBaseline: 'alphabetic',
      textAlign: 'center'
    };
    const fallbackText = new fabric.IText(fallbackConfig.text, fallbackConfig);
    canvas.add(fallbackText);
    canvas.setActiveObject(fallbackText);
    canvas.renderAll();
    saveCanvasState();
    reorderLayers();
    console.log('已使用降级配置添加文字');
  }
};

// 添加基础文字
const addNormalText = (font) => addText('normal', font)

// 艺术字添加别名
const addArtText = (font) => addText('art', font)

/**
 * 添加基础形状元素（矩形/圆形/三角形/直线等）
 * @param {String} type 元素类型（rect/circle/triangle/line/ellipse/ring/arrow）
 */
const addElement = (type) => {
  console.log('添加形状：', type)
  if (!canvas) return

  const baseConfig = {
    id: generateUUID(),
    name: getLayerNameByType(type),
    left: canvas.width / 2,
    top: canvas.height / 2,
    fill: '#FF4D29', // 阿里橙
    stroke: '#333',
    strokeWidth: 1,
    originX: 'center',
    originY: 'center'
  }

  let element = null
  switch (type) {
    case 'rect':
      element = new fabric.Rect({ ...baseConfig, width: 100, height: 60 })
      break
    case 'circle':
      element = new fabric.Circle({ ...baseConfig, radius: 40 })
      break
    case 'ellipse':
      element = new fabric.Ellipse({ ...baseConfig, rx: 60, ry: 40 })
      break
    case 'triangle':
      element = new fabric.Triangle({ ...baseConfig, width: 80, height: 80 })
      break
    case 'line':
      element = new fabric.Line([0, 0, 100, 0], { ...baseConfig, fill: 'none', strokeWidth: 2 })
      break
    case 'ring':
      // 自定义双层圆实现环形
      const outerCircle = new fabric.Circle({ ...baseConfig, radius: 50, fill: 'transparent', strokeWidth: 8 })
      const innerCircle = new fabric.Circle({ ...baseConfig, radius: 30, fill: '#fff' })
      element = new fabric.Group([outerCircle, innerCircle], {
        id: baseConfig.id,
        name: baseConfig.name,
        left: baseConfig.left,
        top: baseConfig.top,
        originX: 'center',
        originY: 'center'
      })
      break
    case 'arrow':
      element = new fabric.Polygon(
          [0, 0, 80, 0, 70, -5, 80, 0, 70, 5],
          { ...baseConfig }
      )
      break
    case 'leftArrow':
      element = new fabric.Polygon(
          [80, 0, 0, 0, 10, -5, 0, 0, 10, 5],
          { ...baseConfig }
      )
      break
    case 'upArrow':
      element = new fabric.Polygon(
          [0, 80, 0, 0, -5, 10, 0, 0, 5, 10],
          { ...baseConfig }
      )
      break
    case 'downArrow':
      element = new fabric.Polygon(
          [0, 0, 0, 80, -5, 70, 0, 80, 5, 70],
          { ...baseConfig }
      )
      break
    case 'doubleArrow':
      element = new fabric.Polygon(
          [0, 0, 60, 0, 50, -5, 60, 0, 50, 5, 60, 0, 100, 0, 90, -5, 100, 0, 90, 5],
          { ...baseConfig }
      )
      break
    case 'dashedLine':
      element = new fabric.Line([0, 0, 100, 0], { ...baseConfig, fill: 'none', strokeWidth: 2, strokeDashArray: [5, 5] })
      break
    case 'diamond':
      element = new fabric.Polygon([40, 0, 80, 40, 40, 80, 0, 40], { ...baseConfig })
      break
    case 'pentagon':
      element = new fabric.Polygon(
          [40, 0, 80, 30, 65, 80, 15, 80, 0, 30],
          { ...baseConfig }
      )
      break
    case 'hexagon':
      element = new fabric.Polygon(
          [40, 0, 80, 20, 80, 60, 40, 80, 0, 60, 0, 20],
          { ...baseConfig }
      )
      break
    case 'star':
      element = new fabric.Polygon(
          fabric.util.makeStar(5, 40),
          { ...baseConfig }
      )
      break
    case 'heart':
      element = new fabric.Path(
          'M20,30 C10,20 0,25 0,35 C0,50 15,65 20,65 C25,65 40,50 40,35 C40,25 30,20 20,30 Z',
          { ...baseConfig, scaleX: 1.5, scaleY: 1.5 }
      )
      break
    case 'cloud':
      element = new fabric.Path(
          'M10,30 Q5,20 15,15 Q20,10 25,15 Q35,10 40,15 Q45,10 50,15 Q55,20 45,25 Q55,30 50,35 Q55,40 45,45 Q35,50 25,45 Q15,50 10,45 Q5,40 10,35 Q5,30 10,30 Z',
          { ...baseConfig, scaleX: 1.2, scaleY: 1.2 }
      )
      break
    case 'roundedRect':
      element = new fabric.Rect({ ...baseConfig, width: 100, height: 60, rx: 10, ry: 10 })
      break
    case 'parallelogram':
      element = new fabric.Polygon([20, 0, 100, 0, 80, 60, 0, 60], { ...baseConfig })
      break
    case 'trapezoid':
      element = new fabric.Polygon([30, 0, 70, 0, 100, 60, 0, 60], { ...baseConfig })
      break
    case 'wave':
      element = new fabric.Path(
          'M0,30 Q25,10 50,30 Q75,50 100,30',
          { ...baseConfig, fill: 'none', strokeWidth: 2 }
      )
      break
    default:
      window.$message?.warn('不支持的元素类型')
      return
  }

  if (element) {
    canvas.add(element)
    canvas.setActiveObject(element)
    canvas.renderAll()
    saveCanvasState()
    reorderLayers()
  }
}

/**
 * 添加素材元素（箭头/贴纸/插画）
 * @param {Object|Array} material 素材数据
 */
const addMaterial = (material) => {
  if (!canvas || !material) {
    console.error('添加素材失败：canvas或material不存在');
    return
  }

  // 处理可能的数组形式参数
  const actualMaterial = Array.isArray(material) ? material[0] : material;
  console.log('添加素材：', actualMaterial);

  if (!actualMaterial) {
    console.error('添加素材失败：material数据无效');
    return
  }

  const { type, config } = actualMaterial
  const baseConfig = {
    id: generateUUID(),
    name: actualMaterial.name || '素材元素',
    left: canvas.width / 2,
    top: canvas.height / 2,
    originX: 'center',
    originY: 'center',
    selectable: true,
    evented: true
  }

  let element = null
  if (type === 'arrow' && config?.points) {
    // 箭头（路径）
    try {
      element = new fabric.Path(
        `M${config.points[0]},${config.points[1]} L${config.points[2]},${config.points[3]} L${config.points[4]},${config.points[5]} L${config.points[6]},${config.points[7]} L${config.points[8]},${config.points[9]} Z`,
        {
          ...baseConfig,
          fill: config.fill || '#333',
          stroke: config.fill || '#333',
          strokeWidth: 1
        }
      )
      console.log('创建箭头元素成功');
    } catch (error) {
      console.error('创建箭头元素失败：', error);
    }
  } else if (type === 'sticker' && config) {
    try {
      if (config.type === 'circle') {
        // 圆形贴纸
        element = new fabric.Circle({
          ...baseConfig,
          radius: config.radius || 40,
          fill: config.fill || '#ffadad'
        })
      } else if (config.type === 'star') {
        // 星星贴纸
        // 简单的五角星实现
        const points = [];
        const radius = config.radius || 40;
        const innerRadius = radius * 0.5;
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? radius : innerRadius;
          const angle = (i * Math.PI) / 5 - Math.PI / 2;
          points.push(r * Math.cos(angle), r * Math.sin(angle));
        }
        element = new fabric.Polygon(points, {
          ...baseConfig,
          fill: config.fill || '#ffd6a5'
        })
      } else if (config.type === 'rect') {
        // 方形贴纸
        element = new fabric.Rect({
          ...baseConfig,
          width: config.width || 80,
          height: config.height || 80,
          fill: config.fill || '#9bf6ff'
        })
      } else if (config.type === 'triangle' && config.points) {
        // 三角形贴纸
        element = new fabric.Polygon(config.points, {
          ...baseConfig,
          fill: config.fill || '#bdb2ff'
        })
      } else if (config.type === 'diamond' && config.points) {
        // 菱形贴纸
        element = new fabric.Polygon(config.points, {
          ...baseConfig,
          fill: config.fill || '#ffc6ff'
        })
      }
      console.log('创建贴纸元素成功');
    } catch (error) {
      console.error('创建贴纸元素失败：', error);
    }
  } else if (type === 'illustration' && config?.type === 'image' && config.url) {
    // 插画图片
    console.log('创建插画元素：', config.url);
    fabric.Image.fromURL(config.url, (img) => {
      try {
        img.set({
          ...baseConfig,
          scaleX: 0.5,
          scaleY: 0.5,
          id: baseConfig.id,
          name: baseConfig.name
        })
        canvas.add(img)
        canvas.setActiveObject(img)
        canvas.renderAll()
        saveCanvasState()
        reorderLayers()
        console.log('添加插画元素成功');
      } catch (error) {
        console.error('添加插画元素失败：', error);
      }
    }, { crossOrigin: 'anonymous' })
    return
  } else {
    console.error('不支持的素材类型：', type);
  }

  if (element) {
    try {
      canvas.add(element)
      canvas.setActiveObject(element)
      canvas.renderAll()
      saveCanvasState()
      reorderLayers()
      console.log('添加元素到画布成功');
    } catch (error) {
      console.error('添加元素到画布失败：', error);
    }
  } else {
    console.error('创建元素失败：element为null');
  }
}

/**
 * 添加图片到画布
 * @param {Object|string} image 图片数据 {id, name, url} 或直接的URL字符串
 */
const addImageToCanvas = (image) => {
  if (!canvas) {
    console.error('添加图片失败：canvas不存在');
    return
  }

  // 处理直接传递的URL字符串
  let imageUrl = '';
  let imageName = '图片元素';
  
  if (typeof image === 'string') {
    imageUrl = image;
  } else if (image?.url) {
    imageUrl = image.url;
    imageName = image.name || '图片元素';
  } else {
    console.error('添加图片失败：图片数据无效');
    return
  }

  console.log('添加图片：', imageUrl);
  
  fabric.Image.fromURL(imageUrl, (img) => {
    try {
      img.set({
        id: generateUUID(),
        name: imageName,
        left: canvas.width / 2,
        top: canvas.height / 2,
        scaleX: 0.6,
        scaleY: 0.6,
        originX: 'center',
        originY: 'center'
      })
      canvas.add(img)
      canvas.setActiveObject(img)
      canvas.renderAll()
      saveCanvasState()
      reorderLayers()
      console.log('图片已添加到画布');
      window.$message?.success('图片已添加到画布')
    } catch (error) {
      console.error('添加图片到画布失败：', error);
      window.$message?.error('添加图片失败：' + error.message)
    }
  }, { 
    crossOrigin: 'anonymous',
    // 添加错误处理
    onError: (err) => {
      console.error('加载图片失败：', err);
      window.$message?.error('加载图片失败：' + err.message)
    }
  })
}

/**
 * 触发本地图片上传
 */
const triggerImageUpload = () => {
  if (localImageUploadRef.value) {
    localImageUploadRef.value.click()
  }
}

/**
 * 处理本地图片上传
 * @param {Event} e 上传事件
 */
const handleLocalImageUpload = (e) => {
  if (!canvas) {
    console.error('上传图片失败：canvas不存在');
    window.$message?.error('上传图片失败：画布未初始化')
    return
  }

  if (!e || !e.target) {
    console.error('上传图片失败：事件对象无效');
    window.$message?.error('上传图片失败：事件对象无效')
    return
  }

  const files = e.target.files || e.dataTransfer?.files
  if (!files || !files.length) {
    console.error('上传图片失败：未选择文件');
    window.$message?.error('上传图片失败：未选择文件')
    return
  }

  const file = files[0]
  console.log('上传本地图片：', file.name, file.size);

  // 验证文件类型
  const validTypes = ['image/png', 'image/jpg', 'image/jpeg', 'image/gif'];
  if (!validTypes.includes(file.type)) {
    console.error('上传图片失败：文件类型不支持');
    window.$message?.error('上传图片失败：仅支持PNG、JPG、JPEG、GIF格式')
    return
  }

  // 验证文件大小（限制5MB）
  const maxSize = 5 * 1024 * 1024; // 5MB
  if (file.size > maxSize) {
    console.error('上传图片失败：文件大小超过限制');
    window.$message?.error('上传图片失败：文件大小不能超过5MB')
    return
  }

  const reader = new FileReader()

  reader.onload = (event) => {
    try {
      fabric.Image.fromURL(event.target.result, (img) => {
        try {
          img.set({
            id: generateUUID(),
            name: '本地图片',
            left: canvas.width / 2,
            top: canvas.height / 2,
            scaleX: 0.6,
            scaleY: 0.6,
            originX: 'center',
            originY: 'center'
          })
          canvas.add(img)
          canvas.setActiveObject(img)
          canvas.renderAll()
          saveCanvasState()
          reorderLayers()
          console.log('本地图片已上传到画布');
          window.$message?.success('本地图片已上传')
        } catch (error) {
          console.error('添加本地图片到画布失败：', error);
          window.$message?.error('添加图片失败：' + error.message)
        }
      }, {
        // 添加错误处理
        onError: (err) => {
          console.error('加载本地图片失败：', err);
          window.$message?.error('加载图片失败：' + err.message)
        }
      })
    } catch (error) {
      console.error('处理本地图片失败：', error);
      window.$message?.error('处理图片失败：' + error.message)
    }
  }

  reader.onerror = (error) => {
    console.error('读取文件失败：', error);
    window.$message?.error('读取文件失败：' + error.message)
  }

  reader.readAsDataURL(file)
  // 清空输入框，允许重复上传同一张图片
  if (localImageUploadRef.value) {
    localImageUploadRef.value.value = ''
  }
}

/**
 * 设置画布背景
 * @param {Object} bg 背景数据 {id, name, url}
 */
const setCanvasBackground = (bg) => {
  if (!canvas || !bg?.url) return

  fabric.Image.fromURL(bg.url, (img) => {
    canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas), {
      scaleX: canvas.width / img.width,
      scaleY: canvas.height / img.height
    })
    canvasConfig.value.bgColor = ''
    saveCanvasState()
    window.$message?.success('画布背景已更新')
  }, { crossOrigin: 'anonymous' })
}

/**
 * 生成二维码
 */
const generateQRCode = () => {
  if (!canvas || !qrContent.value) return

  const qrCanvas = document.getElementById('qrcodeCanvas')
  if (!qrCanvas) return

  // 清空原有二维码
  qrCanvas.getContext('2d').clearRect(0, 0, qrCanvas.width, qrCanvas.height)

  const qrCode = new QRCodeStyling({
    width: 200,
    height: 200,
    data: qrContent.value,
    color: '#FF4D29',
    background: '#ffffff',
    margin: 10
  })

  qrCode.append(qrCanvas)

  // 将二维码转为图片添加到画布
  setTimeout(() => {
    fabric.Image.fromURL(qrCanvas.toDataURL(), (img) => {
      img.set({
        id: generateUUID(),
        name: '二维码',
        left: canvas.width / 2,
        top: canvas.height / 2,
        originX: 'center',
        originY: 'center'
      })
      canvas.add(img)
      canvas.setActiveObject(img)
      canvas.renderAll()
      saveCanvasState()
      reorderLayers()
    })
  }, 100)
}

/**
 * 生成条形码
 */
const generateBarcode = () => {
  if (!canvas || !barcodeContent.value) return

  const barcodeCanvas = document.getElementById('barcodeCanvas')
  if (!barcodeCanvas) return

  // 清空原有条形码
  barcodeCanvas.getContext('2d').clearRect(0, 0, barcodeCanvas.width, barcodeCanvas.height)

  // 生成条形码
  JsBarcode(barcodeCanvas, barcodeContent.value, {
    format: 'EAN13',
    width: 2,
    height: 80,
    color: '#FF4D29',
    displayValue: true
  })

  // 将条形码转为图片添加到画布
  fabric.Image.fromURL(barcodeCanvas.toDataURL(), (img) => {
    img.set({
      id: generateUUID(),
      name: '条形码',
      left: canvas.width / 2,
      top: canvas.height / 2,
      originX: 'center',
      originY: 'center'
    })
    canvas.add(img)
    canvas.setActiveObject(img)
    canvas.renderAll()
    saveCanvasState()
    reorderLayers()
  })
}

/**
 * 同步选中元素属性到右侧面板
 */
const syncElementProps = () => {
  if (!activeObject.value) return

  const obj = activeObject.value
  elementProps.value = {
    left: obj.left || 0,
    top: obj.top || 0,
    width: obj.width || 0,
    height: obj.height || 0,
    angle: obj.angle || 0,
    opacity: obj.opacity || 1,
    fill: obj.fill || '#000',
    stroke: obj.stroke || '#000',
    strokeWidth: obj.strokeWidth || 1,
    strokeDashArray: obj.strokeDashArray || null,
    backgroundColor: obj.backgroundColor || 'transparent',
    fontSize: obj.fontSize || 24,
    text: obj.text || '',
    fontFamily: obj.fontFamily || 'Microsoft YaHei',
    fontWeight: obj.fontWeight || 'normal',
    fontStyle: obj.fontStyle || 'normal',
    textAlign: obj.textAlign || 'center',
    textDecoration: obj.textDecoration || 'none',
    scaleX: obj.scaleX || 1,
    scaleY: obj.scaleY || 1,
    // 外阴影属性
    shadowColor: obj.shadow?.color || 'transparent',
    shadowBlur: obj.shadow?.blur || 0,
    shadowOffsetX: obj.shadow?.offsetX || 0,
    shadowOffsetY: obj.shadow?.offsetY || 0,
    // 内阴影属性
    innerShadowColor: obj.innerShadow?.color || 'transparent',
    innerShadowBlur: obj.innerShadow?.blur || 0,
    innerShadowOffsetX: obj.innerShadow?.offsetX || 0,
    innerShadowOffsetY: obj.innerShadow?.offsetY || 0
  }
  
  // 更新layers数组中对应元素的位置信息，确保右侧面板能动态同步
  const layerIndex = layers.value.findIndex(layer => layer.id === obj.id)
  if (layerIndex !== -1) {
    layers.value[layerIndex] = {
      ...layers.value[layerIndex],
      left: obj.left || 0,
      top: obj.top || 0,
      width: obj.width || 0,
      height: obj.height || 0,
      angle: obj.angle || 0
    }
  }
}

/**
 * 处理右侧面板更新元素属性
 * @param {Object} props 元素属性
 */
const handleUpdateElementProp = (props) => {
  if (!canvas || !activeObject.value) return

  const obj = activeObject.value
  console.log('更新元素属性：', props);
  
  // 分离阴影相关属性
  const shadowProps = {}
  const innerShadowProps = {}
  const otherProps = {}
  
  Object.keys(props).forEach(key => {
    if (key.startsWith('shadow') && !key.startsWith('innerShadow')) {
      // 外阴影属性
      shadowProps[key.replace('shadow', '')] = props[key]
    } else if (key.startsWith('innerShadow')) {
      // 内阴影属性
      innerShadowProps[key.replace('innerShadow', '')] = props[key]
    } else {
      // 其他属性
      otherProps[key] = props[key]
    }
  })
  
  // 更新其他属性
  Object.keys(otherProps).forEach(key => {
    let value = otherProps[key]
    // 直接设置属性，Fabric.js会自动处理各种类型
    obj.set(key, value)
    console.log('更新属性：', key, value);
  })
  
  // 更新外阴影
  if (Object.keys(shadowProps).length > 0) {
    // 确保阴影对象有所有必要的属性
    const shadow = {
      color: shadowProps.Color || (obj.shadow?.color || 'transparent'),
      blur: shadowProps.Blur || (obj.shadow?.blur || 0),
      offsetX: shadowProps.OffsetX || (obj.shadow?.offsetX || 0),
      offsetY: shadowProps.OffsetY || (obj.shadow?.offsetY || 0)
    }
    console.log('构建外阴影对象：', shadow);
    // 如果阴影颜色是transparent，则禁用阴影
    if (shadow.color === 'transparent') {
      obj.set('shadow', null)
      console.log('禁用外阴影');
    } else {
      // 确保外阴影对象格式正确
      obj.set('shadow', new fabric.Shadow(shadow))
      console.log('更新外阴影：', shadow);
    }
  }
  
  // 更新内阴影
  if (Object.keys(innerShadowProps).length > 0) {
    console.log('处理内阴影属性：', innerShadowProps);
    // 构建完整的内阴影对象
    const innerShadow = {
      color: innerShadowProps.Color || (obj.innerShadow?.color || 'transparent'),
      blur: innerShadowProps.Blur || (obj.innerShadow?.blur || 0),
      offsetX: innerShadowProps.OffsetX || (obj.innerShadow?.offsetX || 0),
      offsetY: innerShadowProps.OffsetY || (obj.innerShadow?.offsetY || 0)
    }
    console.log('构建内阴影对象：', innerShadow);
    // 如果内阴影颜色是transparent，则禁用内阴影
    if (innerShadow.color === 'transparent') {
      obj.set('innerShadow', null)
      console.log('禁用内阴影');
    } else {
      // 确保内阴影对象格式正确
      obj.set('innerShadow', new fabric.Shadow(innerShadow))
      console.log('更新内阴影：', innerShadow);
    }
  }

  canvas.renderAll()
  saveCanvasState()
  reorderLayers() // 重新排序图层，确保所有属性都被同步到layers列表
  // 再次检查activeObject.value是否为null，避免组件卸载后执行
  if (activeObject.value) {
    syncElementProps() // 同步右侧面板状态
  }
  console.log('元素属性更新完成');
}

/**
 * 处理图层选中
 * @param {String} layerId 图层ID
 */
const handleSelectLayer = (layerId) => {
  if (!canvas) return

  try {
    const obj = canvas.getObjects().find(item => item.id === layerId)
    if (obj) {
      updateActiveObject(obj)
    }
  } catch (error) {
    console.error('选中图层失败：', error);
  }
}

/**
 * 处理图层上移
 * @param {String} layerId 图层ID
 */
const handleLayerMoveUp = (layerId) => {
  if (!canvas) return
  
  try {
    // 先找到对象
    const obj = canvas.getObjects().find(item => item.id === layerId)
    if (obj) {
      // 直接执行上移操作，不触发中间渲染
      canvas.bringForward(obj)
      // 更新状态
      activeObject.value = obj
      activeLayerId.value = obj.id
      // 重新排序图层
      reorderLayers()
      // 保存状态
      saveCanvasState()
      // 最后渲染
      try {
        canvas.renderAll()
      } catch (e) {
        console.warn('渲染画布失败（已忽略）：', e);
      }
    }
  } catch (error) {
    console.error('上移图层失败：', error);
  }
}

/**
 * 处理图层下移
 * @param {String} layerId 图层ID
 */
const handleLayerMoveDown = (layerId) => {
  if (!canvas) return
  
  try {
    // 先找到对象
    const obj = canvas.getObjects().find(item => item.id === layerId)
    if (obj) {
      // 直接执行下移操作，不触发中间渲染
      canvas.sendBackwards(obj)
      // 更新状态
      activeObject.value = obj
      activeLayerId.value = obj.id
      // 重新排序图层
      reorderLayers()
      // 保存状态
      saveCanvasState()
      // 最后渲染
      try {
        canvas.renderAll()
      } catch (e) {
        console.warn('渲染画布失败（已忽略）：', e);
      }
    }
  } catch (error) {
    console.error('下移图层失败：', error);
  }
}

/**
 * 处理图层置顶
 * @param {String} layerId 图层ID
 */
const handleLayerBringToFront = (layerId) => {
  // 先选中图层
  handleSelectLayer(layerId)
  // 然后执行置顶操作
  bringToFrontByActive()
}

/**
 * 处理图层置底
 * @param {String} layerId 图层ID
 */
const handleLayerSendToBack = (layerId) => {
  // 先选中图层
  handleSelectLayer(layerId)
  // 然后执行置底操作
  sendToBackByActive()
}

/**
 * 切换图层可见性
 * @param {String} layerId 图层ID
 */
const handleToggleLayerVisible = (layerId) => {
  if (!canvas) return

  try {
    const obj = canvas.getObjects().find(item => item.id === layerId)
    if (obj) {
      obj.visible = !obj.visible
      reorderLayers()
      saveCanvasState()
      try {
        canvas.renderAll()
      } catch (e) {
        console.warn('渲染画布失败（已忽略）：', e);
      }
    }
  } catch (error) {
    console.error('切换图层可见性失败：', error);
  }
}

/**
 * 重命名图层
 * @param {Object} params {id, name}
 */
const handleRenameLayer = (params) => {
  if (!canvas) return

  const obj = canvas.getObjects().find(item => item.id === params.id)
  if (obj) {
    obj.name = params.name
    reorderLayers()
    saveCanvasState()
  }
}

/**
 * 删除图层
 * @param {String} layerId 图层ID
 */
const handleDeleteLayer = (layerId) => {
  if (!canvas) return

  const obj = canvas.getObjects().find(item => item.id === layerId)
  if (obj) {
    // 先更新状态
    activeObject.value = null
    activeLayerId.value = ''
    // 再移除对象
    canvas.remove(obj)
    // 重新排序图层
    reorderLayers()
    // 保存状态
    saveCanvasState()
    // 最后渲染
    canvas.renderAll()
  }
}

/**
 * 设置画布尺寸
 * @param {Object} size {width, height}
 */
const handleSetCanvasSize = (size) => {
  if (!canvas) return

  originalCanvasSize.value = {
    width: size.width || 800,
    height: size.height || 600
  }

  canvas.setWidth(originalCanvasSize.value.width)
  canvas.setHeight(originalCanvasSize.value.height)
  canvas.renderAll()
  centerCanvas()
  saveCanvasState()
}

/**
 * 设置画布背景色
 * @param {String} color 颜色值
 */
const handleSetCanvasBg = (color) => {
  if (!canvas) return

  canvas.backgroundColor = color
  canvasConfig.value.bgColor = color
  canvas.renderAll()
  saveCanvasState()
}

/**
 * 选择画布背景图片
 * @param {String} url 图片URL
 */
const handleSelectCanvasBgImage = (url) => {
  setCanvasBackground({ url })
}

/**
 * 切换画布可见性
 */
const handleToggleCanvasVisible = () => {
  isCanvasVisible.value = !isCanvasVisible.value
}

/**
 * 处理画布可见性变化
 * @param {Boolean} val 可见性
 */
const handleCanvasVisibleChange = (val) => {
  isCanvasVisible.value = val
}

/**
 * 保存画布配置
 */
const handleSaveCanvasConfig = () => {
  saveCanvasState()
  window.$message?.success('画布配置已保存')
}

/**
 * 重置画布
 */
const handleResetCanvas = () => {
  if (!canvas) return

  canvas.clear()
  originalCanvasSize.value = { width: 800, height: 600 }
  canvas.setWidth(800)
  canvas.setHeight(600)
  canvas.backgroundColor = '#FFFFFF'
  canvasConfig.value.bgColor = '#FFFFFF'
  canvas.renderAll()
  centerCanvas()
  saveCanvasState()
  reorderLayers()
}

/**
 * 切换元素锁定状态
 * @param {String} layerId 图层ID
 */
const handleToggleElementLock = (layerId) => {
  if (!canvas) return

  const obj = canvas.getObjects().find(item => item.id === layerId)
  if (obj) {
    obj.lockMovementX = !obj.lockMovementX
    obj.lockMovementY = !obj.lockMovementY
    canvas.renderAll()
    reorderLayers()
    saveCanvasState()
  }
}

/**
 * 元素居中
 * @param {String} layerId 图层ID
 */
const handleElementCenter = (layerId, type = 'both') => {
  if (!canvas) return

  const obj = canvas.getObjects().find(item => item.id === layerId)
  if (obj) {
    const centerX = canvas.width / 2
    const centerY = canvas.height / 2
    
    // 根据类型设置不同的居中方式
    if (type === 'horizontal') {
      obj.set({
        left: centerX,
        originX: 'center'
      })
    } else if (type === 'vertical') {
      obj.set({
        top: centerY,
        originY: 'center'
      })
    } else {
      // 默认两者都居中
      obj.set({
        left: centerX,
        top: centerY,
        originX: 'center',
        originY: 'center'
      })
    }
    
    canvas.renderAll()
    saveCanvasState()
    reorderLayers() // 重新排序图层，确保属性同步
  }
}

/**
 * 重置元素大小/位置
 * @param {String} layerId 图层ID
 */
const handleElementReset = (layerId) => {
  if (!canvas) return

  const obj = canvas.getObjects().find(item => item.id === layerId)
  if (obj) {
    // 重置通用属性
    obj.set({
      scaleX: 1,
      scaleY: 1,
      angle: 0,
      opacity: 1,
      shadow: null,
      innerShadow: null
    })
    
    // 重置文字专属属性
    if (obj.type === 'text' || obj.type === 'i-text') {
      obj.set({
        fontFamily: 'Microsoft YaHei',
        fontSize: 16,
        fontWeight: '400',
        fontStyle: 'normal',
        textAlign: 'left',
        lineHeight: 1,
        characterSpacing: 0,
        textWrap: 'wrap',
        overflow: 'visible',
        paddingTop: 0,
        paddingRight: 0,
        paddingBottom: 0,
        paddingLeft: 0,
        fill: '#1D2129',
        stroke: 'transparent',
        strokeWidth: 0
      })
    }
    
    // 重置形状专属属性
    if (['rect','circle','triangle','line','arrow'].includes(obj.type)) {
      obj.set({
        fill: '#FFFFFF',
        stroke: '#FF4D29',
        strokeWidth: 1
      })
    }
    
    canvas.renderAll()
    saveCanvasState()
    reorderLayers() // 重新排序图层，确保属性同步
    syncElementProps() // 同步元素属性到右侧面板
  }
}

/**
 * 加载本地保存的作品
 */
const loadMyWorksFromLocal = () => {
  try {
    const works = localStorage.getItem('editor_my_works')
    if (works) {
      myWorks.value = JSON.parse(works)
    }
  } catch (e) {
    console.warn('加载本地作品失败：', e)
  }
}

/**
 * 保存作品到本地
 */
const saveWork = () => {
  if (!canvas) return

  const work = {
    id: generateUUID(),
    name: `作品_${new Date().getTime()}`,
    createTime: new Date().toLocaleString(),
    canvasState: JSON.stringify(canvas),
    canvasConfig: canvasConfig.value,
    canvasSize: originalCanvasSize.value
  }

  myWorks.value.push(work)
  localStorage.setItem('editor_my_works', JSON.stringify(myWorks.value))
  window.$message?.success('作品已保存')
}

/**
 * 打开本地作品
 * @param {Object} work 作品数据
 */
const openWork = (work) => {
  if (!canvas || !work?.canvasState) return

  canvas.loadFromJSON(work.canvasState, () => {
    originalCanvasSize.value = work.canvasSize || { width: 800, height: 600 }
    canvasConfig.value = work.canvasConfig || { width: 800, height: 600, bgColor: '#FFFFFF' }
    canvas.setWidth(originalCanvasSize.value.width)
    canvas.setHeight(originalCanvasSize.value.height)
    canvas.backgroundColor = canvasConfig.value.bgColor
    canvas.renderAll()
    centerCanvas()
    saveCanvasState()
    reorderLayers()
    window.$message?.success('作品已打开')
  })
}

/**
 * 删除本地作品
 * @param {String} workId 作品ID
 */
const deleteWork = (workId) => {
  myWorks.value = myWorks.value.filter(item => item.id !== workId)
  localStorage.setItem('editor_my_works', JSON.stringify(myWorks.value))
  window.$message?.success('作品已删除')
}

/**
 * 导出为PNG
 */
const exportAsPng = () => {
  if (!canvas) return

  // 临时恢复100%缩放导出
  const currentZoom = canvas.getZoom()
  canvas.setZoom(1)
  centerCanvas()

  setTimeout(() => {
    const dataUrl = canvas.toDataURL({
      format: 'png',
      quality: 1.0
    })

    // 创建下载链接
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = `编辑器导出_${new Date().getTime()}.png`
    link.click()

    // 恢复原有缩放
    canvas.setZoom(currentZoom)
    centerCanvas()
    window.$message?.success('PNG已导出')
  }, 100)
}

/**
 * AI生成文字（占位实现）
 */
const aiGenerateText = () => {
  window.$message?.info('AI文字生成中...')
  // 实际项目中替换为真实AI接口调用
  setTimeout(() => {
    addText('normal', { text: aiPrompt.value })
  }, 1000)
}

/**
 * AI生成图片（占位实现）
 */
const aiGenerateImage = () => {
  window.$message?.info('AI图片生成中...')
  // 实际项目中替换为真实AI接口调用
  setTimeout(() => {
    addImageToCanvas({
      url: 'https://picsum.photos/seed/ai-image/400/300',
      name: 'AI生成图片'
    })
  }, 1500)
}

/**
 * AI排版（占位实现）
 */
const aiLayout = () => {
  window.$message?.info('AI排版中...')
  // 实际项目中替换为真实AI排版逻辑
  setTimeout(() => {
    window.$message?.success('AI排版完成')
  }, 1000)
}

/**
 * 导入PSD（占位）
 */
const importPSD = () => {
  window.$message?.warn('PSD导入功能暂未实现')
}

/**
 * 导入JSON
 */
const importJSON = (e) => {
  if (!canvas) return

  const files = e.target.files || e.dataTransfer.files
  if (!files.length) return

  const file = files[0]
  const reader = new FileReader()

  reader.onload = (event) => {
    try {
      const json = JSON.parse(event.target.result)
      canvas.loadFromJSON(json, () => {
        canvas.renderAll()
        centerCanvas()
        saveCanvasState()
        reorderLayers()
        window.$message?.success('JSON导入成功')
      })
    } catch (e) {
      console.error('导入JSON失败：', e)
      window.$message?.error('JSON格式错误')
    }
  }

  reader.readAsText(file)
}

/**
 * 导出JSON
 */
const exportJSON = () => {
  if (!canvas) return

  const json = JSON.stringify(canvas)
  const blob = new Blob([json], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `编辑器导出_${new Date().getTime()}.json`
  link.click()
  URL.revokeObjectURL(link.href)
  window.$message?.success('JSON已导出')
}

/**
 * 预览切换
 */
const togglePreview = () => {
  if (!canvas) return

  previewVisible.value = !previewVisible.value
  if (previewVisible.value) {
    // 生成预览图
    html2canvas(canvasWrapperRef.value.canvasContainer, {
      scale: 2,
      useCORS: true
    }).then(canvas => {
      previewImg.value = canvas.toDataURL('image/png')
    })
  }
}

// 组件生命周期钩子
onUnmounted(() => {
  console.log('Editor组件已销毁，清理资源...');
  
  // 设置组件销毁标志
  isComponentDestroyed = true;
  
  // 清理全局事件监听器
  window.removeEventListener('resize', centerCanvas);
  
  // 清理画布事件监听器
  if (canvas) {
    // 移除所有画布事件监听器
    canvas.off('selection:created');
    canvas.off('selection:updated');
    canvas.off('selection:cleared');
    canvas.off('object:modified');
    canvas.off('object:added');
    canvas.off('object:removed');
    canvas.off('mouse:down');
    canvas.off('mouse:move');
    canvas.off('mouse:up');
    canvas.off('mouse:out');
    
    // 清理画布实例
    canvas.dispose();
    canvas = null;
  }
  
  // 清空容器引用
  canvasContainer = null;
  
  // 重置状态
  isCanvasInited.value = false;
  
  console.log('Editor组件资源清理完成');
});
</script>

<style scoped>
.editor-container {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.editor-main {
  flex: 1;
  display: flex;
  height: calc(100vh - 60px);
}
</style>
