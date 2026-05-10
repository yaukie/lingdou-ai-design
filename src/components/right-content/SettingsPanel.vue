<template>
  <div class="panel-inner">
    <!-- 导入颜色选择器组件 -->
    <ColorPicker 
      v-model="testColor" 
      v-if="false"
    />

    <!-- 画布设置模式：未选中元素/选中背景 -->
    <div v-if="isCanvasMode" class="canvas-settings">
      <div class="panel-subtitle">画布设置</div>
      <!-- 画布尺寸 -->
      <div class="form-item">
        <div class="form-label">
          <span>画布尺寸（px）</span>
          <span class="form-label-hint">宽度 × 高度</span>
        </div>
        <div class="form-row">
          <div class="form-item">
            <input
                class="form-input"
                v-model.number="canvasWidth"
                placeholder="宽度"
                @blur="handleCanvasSizeChange"
                @keyup.enter="handleCanvasSizeChange"
                oninput="value=value.replace(/\D/g,'');if(value<1)value=1"
            />
          </div>
          <div class="form-item">
            <input
                class="form-input"
                v-model.number="canvasHeight"
                placeholder="高度"
                @blur="handleCanvasSizeChange"
                @keyup.enter="handleCanvasSizeChange"
                oninput="value=value.replace(/\D/g,'');if(value<1)value=1"
            />
          </div>
        </div>
      </div>
      <!-- 画布背景 -->
      <div class="form-item">
        <div class="form-label">
          <span>画布背景</span>
        </div>
        <ColorPicker
            v-model="canvasBgColor"
            @update:modelValue="$emit('set-canvas-bg', canvasBgColor)"
        />
        <button
            class="form-btn secondary"
            style="width: 100%; margin-top: 12px;"
            @click="$emit('select-canvas-bg-image')"
        >
          选择图片背景
        </button>
      </div>
      <!-- 画布可见性 -->
      <div class="form-item" style="display: flex; align-items: center; justify-content: space-between;">
        <div class="form-label" style="margin-bottom: 0;">画布可见性</div>
        <div
            class="form-switch"
            :class="{ active: isCanvasVisible }"
            @click="$emit('toggle-canvas-visible')"
        ></div>
      </div>
      <!-- 画布操作按钮 -->
      <div class="btn-group">
        <button class="form-btn secondary" @click="handleResetCanvas">重置画布</button>
        <button class="form-btn primary" @click="$emit('save-canvas-config')">保存配置</button>
      </div>
    </div>

    <!-- 元素设置模式：选中普通元素 -->
    <div v-else-if="activeElement" class="element-settings">
      <div class="panel-subtitle">{{ getElementName(activeElement.type) }}设置</div>
      <!-- 通用设置：所有元素都有 -->
      <div class="panel-subtitle">通用设置</div>
      <!-- 位置X/Y -->
      <div class="form-item">
        <div class="form-label">
          <span>位置（px）</span>
          <span class="form-label-hint">X, Y</span>
        </div>
        <div class="form-row">
          <div class="form-item">
            <input
                class="form-input"
                v-model.number="elementX"
                placeholder="X"
                @blur="handleElementPropChange('left')"
                @keyup.enter="handleElementPropChange('left')"
                oninput="value=value.replace(/\D/g,'')"
            />
          </div>
          <div class="form-item">
            <input
                class="form-input"
                v-model.number="elementY"
                placeholder="Y"
                @blur="handleElementPropChange('top')"
                @keyup.enter="handleElementPropChange('top')"
                oninput="value=value.replace(/\D/g,'')"
            />
          </div>
        </div>
      </div>
      <!-- 尺寸宽/高 -->
      <div class="form-item">
        <div class="form-label">
          <span>尺寸（px）</span>
          <span class="form-label-hint">宽度 × 高度</span>
        </div>
        <div class="form-row">
          <div class="form-item">
            <input
                class="form-input"
                v-model.number="elementWidth"
                placeholder="宽度"
                @blur="handleElementPropChange('width')"
                @keyup.enter="handleElementPropChange('width')"
                oninput="value=value.replace(/\D/g,'');if(value<1)value=1"
            />
          </div>
          <div class="form-item">
            <input
                class="form-input"
                v-model.number="elementHeight"
                placeholder="高度"
                @blur="handleElementPropChange('height')"
                @keyup.enter="handleElementPropChange('height')"
                oninput="value=value.replace(/\D/g,'');if(value<1)value=1"
            />
          </div>
        </div>
      </div>
      <!-- 旋转/透明度 -->
      <div class="form-item">
        <div class="form-label">
          <span>旋转/透明度</span>
          <span class="form-label-hint">角度 / 百分比</span>
        </div>
        <div class="form-row">
          <div class="form-item">
            <input
                class="form-input"
                v-model.number="elementRotate"
                placeholder="旋转(°)"
                @blur="handleElementPropChange('angle')"
                @keyup.enter="handleElementPropChange('angle')"
                oninput="value=value.replace(/\D/g,'')"
            />
          </div>
          <div class="form-item">
            <input
                class="form-input"
                v-model.number="elementOpacity"
                placeholder="透明度(0-100)"
                @blur="handleElementPropChange('opacity')"
                @keyup.enter="handleElementPropChange('opacity')"
                oninput="value=value.replace(/\D/g,'');if(value<0)value=0;if(value>100)value=100"
            />
          </div>
        </div>
      </div>
      <!-- 元素锁定 -->
      <div class="form-item" style="display: flex; align-items: center; justify-content: space-between;">
        <div class="form-label" style="margin-bottom: 0;">{{ activeElement.lockMovementX ? '解锁' : '锁定' }}元素</div>
        <div
            class="form-switch"
            :class="{ active: activeElement.lockMovementX }"
            @click="$emit('toggle-element-lock', activeLayerId)"
        ></div>
      </div>

      <!-- 图层混合模式 -->
      <div class="form-item">
        <div class="form-label">
          <span>混合模式</span>
        </div>
        <select
            class="form-select"
            v-model="elementBlendMode"
            @change="handleElementPropChange('globalCompositeOperation')"
        >
          <option value="source-over">正常</option>
          <option value="destination-over">穿透</option>
          <!-- 暗色模式 -->
          <option value="multiply">正片叠底</option>
          <option value="darken">变暗</option>
          <option value="color-burn">颜色加深</option>
          <!-- 亮色模式 -->
          <option value="screen">滤色</option>
          <option value="lighten">变亮</option>
          <option value="color-dodge">颜色减淡</option>
          <!-- 对比模式 -->
          <option value="difference">差集</option>
          <option value="exclusion">排除</option>
          <!-- 颜色模式 -->
          <option value="hue">色相</option>
          <option value="saturation">饱和度</option>
          <option value="color">颜色</option>
          <option value="luminosity">明度</option>
        </select>
      </div>

      <div class="divider"></div>

      <!-- 外观设置：所有元素都有 -->
      <div class="panel-subtitle">外观设置</div>
      <!-- 填充颜色 -->
      <div class="form-item" v-if="activeElement.type !== 'line' && activeElement.type !== 'arrow' && activeElement.type !== 'leftArrow' && activeElement.type !== 'upArrow' && activeElement.type !== 'downArrow' && activeElement.type !== 'doubleArrow' && activeElement.type !== 'dashedLine' && activeElement.type !== 'wave'">
        <div class="form-label">填充颜色</div>
        <ColorPicker 
          v-model="elementFill"
          @update:modelValue="handleElementPropChange('fill')"
        />
      </div>
      <!-- 边框设置 -->
      <div class="form-item">
        <div class="form-label">边框设置</div>
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
          <ColorPicker 
            v-model="elementStroke"
            @update:modelValue="handleElementPropChange('stroke')"
            style="flex: 1;"
          />
          <input
              class="form-input w-1-2"
              v-model.number="elementStrokeWidth"
              placeholder="宽度"
              @blur="handleElementPropChange('strokeWidth')"
              @keyup.enter="handleElementPropChange('strokeWidth')"
              oninput="value=value.replace(/\D/g,'');if(value<0)value=0"
          />
        </div>
        <!-- 边框样式 -->
        <select
            class="form-select"
            v-model="elementStrokeDashArray"
            @change="handleElementPropChange('strokeDashArray')"
        >
          <option value="null">实线</option>
          <option value="[5, 5]">虚线</option>
          <option value="[10, 5]">长虚线</option>
          <option value="[2, 2]">点线</option>
          <option value="[10, 5, 2, 5]">虚线加点</option>
        </select>
      </div>
      <!-- 背景颜色（文字元素） -->
      <div class="form-item" v-if="activeElement.type === 'i-text' || activeElement.type === 'text'">
        <div class="form-label">背景颜色</div>
        <ColorPicker 
          v-model="elementBackgroundColor"
          @update:modelValue="handleElementPropChange('backgroundColor')"
        />
      </div>

      <div class="divider"></div>

      <!-- 文字专属设置 -->
      <div v-if="activeElement.type === 'i-text' || activeElement.type === 'text'">
        <div class="panel-subtitle">文字设置</div>
        <!-- 内容编辑 -->
        <div class="form-item">
          <div class="form-label">
            <span>内容</span>
            <span class="form-label-hint">Ctrl+Enter 保存</span>
          </div>
          <textarea
              class="form-textarea"
              v-model="elementTextContent"
              placeholder="输入文字内容"
              @blur="handleElementPropChange('text')"
              @keyup.enter.ctrl="handleElementPropChange('text')"
          ></textarea>
        </div>
        <!-- 字体/字号/粗细 -->
        <div class="form-item">
          <div class="form-label">字体</div>
          <div style="display: flex; flex-direction: column; gap: 8px;">
            <select
                class="form-select"
                v-model="elementFontFamily"
                @change="handleElementPropChange('fontFamily')"
            >
              <!-- 中文字体 -->
              <option value="Microsoft YaHei">微软雅黑</option>
              <option value="SimSun">宋体</option>
              <option value="SimHei">黑体</option>
              <option value="KaiTi">楷体</option>
              <option value="FangSong">仿宋</option>
              <option value="YouYuan">幼圆</option>
              <option value="STSong">华文宋体</option>
              <option value="STHeiti">华文黑体</option>
              <option value="STKaiti">华文楷体</option>
              <option value="STZhongsong">华文中宋</option>
              <!-- 英文字体 -->
              <option value="Arial">Arial</option>
              <option value="Times New Roman">Times New Roman</option>
              <option value="Helvetica">Helvetica</option>
              <option value="Verdana">Verdana</option>
              <option value="Georgia">Georgia</option>
              <option value="Courier New">Courier New</option>
              <option value="Impact">Impact</option>
              <option value="Comic Sans MS">Comic Sans MS</option>
              <option value="Trebuchet MS">Trebuchet MS</option>
              <option value="Palatino">Palatino</option>
            </select>
          </div>
        </div>
        <div class="form-item">
          <div style="display: flex; align-items: center; gap: 16px;">
            <div style="flex: 1;">
              <div class="form-label">粗细</div>
              <select
                  class="form-select"
                  v-model="elementFontWeight"
                  @change="handleElementPropChange('fontWeight')"
                  style="width: 100%;"
              >
                <option value="400">正常</option>
                <option value="500">中等</option>
                <option value="600">半粗</option>
                <option value="700">粗体</option>
              </select>
            </div>
            <div style="flex: 1;">
              <div class="form-label">大小</div>
              <input
                  class="form-input"
                  v-model.number="elementFontSize"
                  placeholder="大小"
                  @blur="handleElementPropChange('fontSize')"
                  @keyup.enter="handleElementPropChange('fontSize')"
                  oninput="value=value.replace(/\D/g,'');if(value<12)value=12"
                  style="width: 100%;"
              />
            </div>
          </div>
        </div>
        <!-- 行距和字距 -->
        <div class="form-item">
          <div style="display: flex; align-items: center; gap: 16px;">
            <div style="flex: 1;">
              <div class="form-label">行距</div>
              <div style="display: flex; align-items: center; width: 100%; gap: 8px;">
                <input
                    type="range"
                    class="form-slider"
                    v-model.number="elementLineHeight"
                    min="1"
                    max="5"
                    step="0.1"
                    @input="handleElementPropChange('lineHeight')"
                    style="flex: 1;"
                />
                <input
                    class="form-input"
                    v-model.number="elementLineHeight"
                    placeholder="1"
                    @blur="handleElementPropChange('lineHeight')"
                    @keyup.enter="handleElementPropChange('lineHeight')"
                    oninput="value=value.replace(/[^\d.]/g,'');if(value<1)value=1;if(value>5)value=5"
                    style="width: 60px;"
                />
              </div>
            </div>
            <div style="flex: 1;">
              <div class="form-label">字距</div>
              <div style="display: flex; align-items: center; width: 100%; gap: 8px;">
                <input
                    type="range"
                    class="form-slider"
                    v-model.number="elementCharacterSpacing"
                    min="-10"
                    max="50"
                    step="1"
                    @input="handleElementPropChange('characterSpacing')"
                    style="flex: 1;"
                />
                <input
                    class="form-input"
                    v-model.number="elementCharacterSpacing"
                    placeholder="0"
                    @blur="handleElementPropChange('characterSpacing')"
                    @keyup.enter="handleElementPropChange('characterSpacing')"
                    oninput="value=value.replace(/[^\d.-]/g,'');if(value<-10)value=-10;if(value>50)value=50"
                    style="width: 60px;"
                />
              </div>
            </div>
          </div>
        </div>
        <!-- 文本换行规则 -->
        <div class="form-item">
          <div class="form-label">文本换行规则</div>
          <select
              class="form-select"
              v-model="elementTextWrap"
              @change="handleElementPropChange('textWrap')"
          >
            <option value="wrap">换行点自动换行</option>
            <option value="no-wrap">不换行</option>
            <option value="char">字符换行</option>
          </select>
        </div>
        <!-- 文字样式和对齐 -->
        <div class="form-item">
          <div class="form-label">文字样式</div>
          <div class="button-group" style="display: flex; gap: 6px; margin-bottom: 12px;">
            <button
                class="style-btn"
                :class="{ active: elementItalic }"
                @click="elementItalic = !elementItalic; handleElementPropChange('fontStyle')"
                title="斜体"
                style="width: 40px; height: 36px; display: flex; align-items: center; justify-content: center; border: 1px solid #e5e7eb; border-radius: 6px; background: white; cursor: pointer; font-style: italic; font-weight: 500; transition: all 0.3s ease;"
            >I</button>
            <button
                class="style-btn"
                :class="{ active: elementUnderline }"
                @click="elementUnderline = !elementUnderline; handleElementPropChange('underline')"
                title="下划线"
                style="width: 40px; height: 36px; display: flex; align-items: center; justify-content: center; border: 1px solid #e5e7eb; border-radius: 6px; background: white; cursor: pointer; text-decoration: underline; font-weight: 500; transition: all 0.3s ease;"
            >U</button>
            <button
                class="style-btn"
                :class="{ active: elementLineThrough }"
                @click="elementLineThrough = !elementLineThrough; handleElementPropChange('lineThrough')"
                title="删除线"
                style="width: 40px; height: 36px; display: flex; align-items: center; justify-content: center; border: 1px solid #e5e7eb; border-radius: 6px; background: white; cursor: pointer; text-decoration: line-through; font-weight: 500; transition: all 0.3s ease;"
            >S</button>
          </div>
        </div>
        <div class="form-item">
          <div class="form-label">文字对齐</div>
          <div class="button-group" style="display: flex; gap: 6px;">
            <button
                class="align-btn"
                :class="{ active: elementTextAlign === 'left' }"
                @click="elementTextAlign = 'left'; handleElementPropChange('textAlign')"
                title="左对齐"
                style="flex: 1; height: 36px; display: flex; align-items: center; justify-content: center; border: 1px solid #e5e7eb; border-radius: 6px; background: white; cursor: pointer; font-weight: 500; transition: all 0.3s ease;"
            >左</button>
            <button
                class="align-btn"
                :class="{ active: elementTextAlign === 'center' }"
                @click="elementTextAlign = 'center'; handleElementPropChange('textAlign')"
                title="居中对齐"
                style="flex: 1; height: 36px; display: flex; align-items: center; justify-content: center; border: 1px solid #e5e7eb; border-radius: 6px; background: white; cursor: pointer; font-weight: 500; transition: all 0.3s ease;"
            >中</button>
            <button
                class="align-btn"
                :class="{ active: elementTextAlign === 'right' }"
                @click="elementTextAlign = 'right'; handleElementPropChange('textAlign')"
                title="右对齐"
                style="flex: 1; height: 36px; display: flex; align-items: center; justify-content: center; border: 1px solid #e5e7eb; border-radius: 6px; background: white; cursor: pointer; font-weight: 500; transition: all 0.3s ease;"
            >右</button>
            <button
                class="align-btn"
                :class="{ active: elementTextAlign === 'justify' }"
                @click="elementTextAlign = 'justify'; handleElementPropChange('textAlign')"
                title="两端对齐"
                style="flex: 1; height: 36px; display: flex; align-items: center; justify-content: center; border: 1px solid #e5e7eb; border-radius: 6px; background: white; cursor: pointer; font-weight: 500; transition: all 0.3s ease;"
            >两</button>
          </div>
        </div>
        <!-- 超出显示控制 -->
        <div class="form-item">
          <div class="form-label">超出显示</div>
          <div class="button-group" style="display: flex; gap: 6px;">
            <button
                class="overflow-btn"
                :class="{ active: elementOverflow === 'visible' }"
                @click="elementOverflow = 'visible'; handleElementPropChange('overflow')"
                style="flex: 1; height: 36px; display: flex; align-items: center; justify-content: center; border: 1px solid #e5e7eb; border-radius: 6px; background: white; cursor: pointer; font-weight: 500; transition: all 0.3s ease;"
            >超出显示</button>
            <button
                class="overflow-btn"
                :class="{ active: elementOverflow === 'hidden' }"
                @click="elementOverflow = 'hidden'; handleElementPropChange('overflow')"
                style="flex: 1; height: 36px; display: flex; align-items: center; justify-content: center; border: 1px solid #e5e7eb; border-radius: 6px; background: white; cursor: pointer; font-weight: 500; transition: all 0.3s ease;"
            >超出隐藏</button>
            <button
                class="overflow-btn"
                :class="{ active: elementOverflow === 'custom' }"
                @click="elementOverflow = 'custom'; handleElementPropChange('overflow')"
                style="flex: 1; height: 36px; display: flex; align-items: center; justify-content: center; border: 1px solid #e5e7eb; border-radius: 6px; background: white; cursor: pointer; font-weight: 500; transition: all 0.3s ease;"
            >自定义</button>
          </div>
        </div>
        <!-- 文字颜色 -->
        <div class="form-item">
          <div class="form-label">文字颜色</div>
          <ColorPicker 
            v-model="elementColor"
            @update:modelValue="handleElementPropChange('fill')"
          />
        </div>

        <!-- 文字描边 -->
        <div class="form-item">
          <div class="form-label">文字描边</div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <ColorPicker 
              v-model="elementTextStroke"
              @update:modelValue="handleElementPropChange('stroke')"
            />
            <input
                class="form-input w-1-2"
                v-model.number="elementTextStrokeWidth"
                placeholder="描边宽度"
                @blur="handleElementPropChange('strokeWidth')"
                @keyup.enter="handleElementPropChange('strokeWidth')"
                oninput="value=value.replace(/\D/g,'');if(value<0)value=0"
            />
          </div>
        </div>

        <!-- 文本内边距 -->
        <div class="form-item">
          <div class="form-label">文本内边距</div>
          <div class="padding-controls" style="display: flex; gap: 6px;">
            <div style="flex: 1; display: flex; flex-direction: column; align-items: center;">
              <div style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">上</div>
              <input
                  class="form-input"
                  v-model.number="elementPaddingTop"
                  placeholder="0"
                  @blur="handleElementPropChange('paddingTop')"
                  @keyup.enter="handleElementPropChange('paddingTop')"
                  oninput="value=value.replace(/\D/g,'');if(value<0)value=0;if(value>50)value=50"
                  style="width: 100%; text-align: center;"
              />
            </div>
            <div style="flex: 1; display: flex; flex-direction: column; align-items: center;">
              <div style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">右</div>
              <input
                  class="form-input"
                  v-model.number="elementPaddingRight"
                  placeholder="0"
                  @blur="handleElementPropChange('paddingRight')"
                  @keyup.enter="handleElementPropChange('paddingRight')"
                  oninput="value=value.replace(/\D/g,'');if(value<0)value=0;if(value>50)value=50"
                  style="width: 100%; text-align: center;"
              />
            </div>
            <div style="flex: 1; display: flex; flex-direction: column; align-items: center;">
              <div style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">下</div>
              <input
                  class="form-input"
                  v-model.number="elementPaddingBottom"
                  placeholder="0"
                  @blur="handleElementPropChange('paddingBottom')"
                  @keyup.enter="handleElementPropChange('paddingBottom')"
                  oninput="value=value.replace(/\D/g,'');if(value<0)value=0;if(value>50)value=50"
                  style="width: 100%; text-align: center;"
              />
            </div>
            <div style="flex: 1; display: flex; flex-direction: column; align-items: center;">
              <div style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">左</div>
              <input
                  class="form-input"
                  v-model.number="elementPaddingLeft"
                  placeholder="0"
                  @blur="handleElementPropChange('paddingLeft')"
                  @keyup.enter="handleElementPropChange('paddingLeft')"
                  oninput="value=value.replace(/\D/g,'');if(value<0)value=0;if(value>50)value=50"
                  style="width: 100%; text-align: center;"
              />
            </div>
          </div>
        </div>

        <!-- 填充 -->
        <div class="form-item">
          <div class="form-label">填充</div>
          <ColorPicker 
            v-model="elementFill"
            @update:modelValue="handleElementPropChange('fill')"
          />
        </div>

        <!-- 阴影设置 -->
        <div class="form-item">
          <div class="form-label">外阴影</div>
          <ColorPicker 
            v-model="elementShadowColor"
            @update:modelValue="handleElementPropChange('shadowColor')"
            style="width: 100%; margin-bottom: 8px;"
          />
          <div style="display: flex; align-items: center; width: 100%;">
            <input
                type="range"
                v-model.number="elementShadowBlur"
                min="0"
                max="50"
                step="1"
                @input="handleElementPropChange('shadowBlur')"
                style="flex: 1; margin-right: 8px; -webkit-appearance: none; appearance: none; width: 100%; height: 6px; background: #f0f2f5; border-radius: 3px; outline: none; cursor: pointer;"
            />
            <input
                class="form-input w-1-4"
                v-model.number="elementShadowBlur"
                placeholder="模糊度"
                @blur="handleElementPropChange('shadowBlur')"
                @keyup.enter="handleElementPropChange('shadowBlur')"
                oninput="value=value.replace(/\D/g,'');if(value<0)value=0"
                style="width: 60px;"
            />
          </div>
        </div>

        <div class="form-item">
          <div class="form-label">阴影偏移</div>
          <!-- X偏移 -->
          <div style="display: flex; align-items: center; width: 100%; margin-bottom: 8px;">
            <input
                type="range"
                v-model.number="elementShadowOffsetX"
                min="-50"
                max="50"
                step="1"
                @input="handleElementPropChange('shadowOffsetX')"
                style="flex: 1; margin-right: 8px; -webkit-appearance: none; appearance: none; width: 100%; height: 6px; background: #f0f2f5; border-radius: 3px; outline: none; cursor: pointer;"
            />
            <input
                class="form-input w-1-4"
                v-model.number="elementShadowOffsetX"
                placeholder="X偏移"
                @blur="handleElementPropChange('shadowOffsetX')"
                @keyup.enter="handleElementPropChange('shadowOffsetX')"
                oninput="value=value.replace(/[^-\d]/g,'');if(value === '-') value = ''"
                style="width: 60px;"
            />
          </div>
          <!-- Y偏移 -->
          <div style="display: flex; align-items: center; width: 100%;">
            <input
                type="range"
                v-model.number="elementShadowOffsetY"
                min="-50"
                max="50"
                step="1"
                @input="handleElementPropChange('shadowOffsetY')"
                style="flex: 1; margin-right: 8px; -webkit-appearance: none; appearance: none; width: 100%; height: 6px; background: #f0f2f5; border-radius: 3px; outline: none; cursor: pointer;"
            />
            <input
                class="form-input w-1-4"
                v-model.number="elementShadowOffsetY"
                placeholder="Y偏移"
                @blur="handleElementPropChange('shadowOffsetY')"
                @keyup.enter="handleElementPropChange('shadowOffsetY')"
                oninput="value=value.replace(/[^-\d]/g,'');if(value === '-') value = ''"
                style="width: 60px;"
            />
          </div>
        </div>

        <!-- 内阴影 -->
        <div class="form-item">
          <div class="form-label">内阴影</div>
          <ColorPicker 
            v-model="elementInnerShadowColor"
            @update:modelValue="handleElementPropChange('innerShadowColor')"
            style="width: 100%; margin-bottom: 8px;"
          />
          <div style="display: flex; align-items: center; width: 100%;">
            <input
                type="range"
                v-model.number="elementInnerShadowBlur"
                min="0"
                max="50"
                step="1"
                @input="handleElementPropChange('innerShadowBlur')"
                style="flex: 1; margin-right: 8px; -webkit-appearance: none; appearance: none; width: 100%; height: 6px; background: #f0f2f5; border-radius: 3px; outline: none; cursor: pointer;"
            />
            <input
                class="form-input w-1-4"
                v-model.number="elementInnerShadowBlur"
                placeholder="模糊度"
                @blur="handleElementPropChange('innerShadowBlur')"
                @keyup.enter="handleElementPropChange('innerShadowBlur')"
                oninput="value=value.replace(/\D/g,'');if(value<0)value=0"
                style="width: 60px;"
            />
          </div>
        </div>

        <div class="form-item">
          <div class="form-label">内阴影偏移</div>
          <div style="display: flex; align-items: center; width: 100%; margin-bottom: 8px;">
            <input
                type="range"
                v-model.number="elementInnerShadowOffsetX"
                min="-50"
                max="50"
                step="1"
                @input="handleElementPropChange('innerShadowOffsetX')"
                style="flex: 1; margin-right: 8px; -webkit-appearance: none; appearance: none; width: 100%; height: 6px; background: #f0f2f5; border-radius: 3px; outline: none; cursor: pointer;"
            />
            <input
                class="form-input w-1-4"
                v-model.number="elementInnerShadowOffsetX"
                placeholder="X偏移"
                @blur="handleElementPropChange('innerShadowOffsetX')"
                @keyup.enter="handleElementPropChange('innerShadowOffsetX')"
                oninput="value=value.replace(/[^-\d]/g,'');if(value === '-') value = ''"
                style="width: 60px;"
            />
          </div>
          <div style="display: flex; align-items: center; width: 100%;">
            <input
                type="range"
                v-model.number="elementInnerShadowOffsetY"
                min="-50"
                max="50"
                step="1"
                @input="handleElementPropChange('innerShadowOffsetY')"
                style="flex: 1; margin-right: 8px; -webkit-appearance: none; appearance: none; width: 100%; height: 6px; background: #f0f2f5; border-radius: 3px; outline: none; cursor: pointer;"
            />
            <input
                class="form-input w-1-4"
                v-model.number="elementInnerShadowOffsetY"
                placeholder="Y偏移"
                @blur="handleElementPropChange('innerShadowOffsetY')"
                @keyup.enter="handleElementPropChange('innerShadowOffsetY')"
                oninput="value=value.replace(/[^-\d]/g,'');if(value === '-') value = ''"
                style="width: 60px;"
            />
          </div>
        </div>

        <!-- 测试插件插槽 -->
        <div class="form-item">
          <div class="form-label">测试插件插槽</div>
          <button class="form-btn secondary" @click="handlePrintJSON">打印JSON</button>
        </div>
      </div>

      <!-- 形状专属设置（矩形/圆形/三角形/直线/箭头等） -->
      <div v-if="['rect','circle','triangle','line','arrow','ellipse','ring','leftArrow','upArrow','downArrow','doubleArrow','dashedLine','diamond','pentagon','hexagon','star','heart','cloud','roundedRect','parallelogram','trapezoid','wave','image'].includes(activeElement.type)">
        <div class="panel-subtitle" style="font-size: 12px; color: $text-light; margin-bottom: 8px;">形状设置</div>
        <!-- 填充色 -->
        <div class="form-item" v-if="['rect','circle','triangle','ellipse','ring','diamond','pentagon','hexagon','star','heart','cloud','roundedRect','parallelogram','trapezoid','image'].includes(activeElement.type)">
          <div class="form-label">填充色</div>
          <ColorPicker 
            v-model="elementFill"
            @update:modelValue="handleElementPropChange('fill')"
          />
        </div>
        <!-- 边框色/宽度 -->
        <div class="form-item">
          <div class="form-label">边框设置</div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <ColorPicker 
              v-model="elementStroke"
              @update:modelValue="handleElementPropChange('stroke')"
              style="flex: 1;"
            />
            <input
                class="form-input w-1-2"
                v-model.number="elementStrokeWidth"
                placeholder="边框宽度"
                @blur="handleElementPropChange('strokeWidth')"
                @keyup.enter="handleElementPropChange('strokeWidth')"
                oninput="value=value.replace(/\D/g,'');if(value<0)value=0"
            />
          </div>
        </div>
        
        <!-- 阴影设置 -->
        <div class="form-item">
          <div class="form-label">外阴影</div>
          <ColorPicker 
            v-model="elementShadowColor"
            @update:modelValue="handleElementPropChange('shadowColor')"
            style="width: 100%; margin-bottom: 8px;"
          />
          <div style="display: flex; align-items: center; width: 100%;">
            <input
                type="range"
                v-model.number="elementShadowBlur"
                min="0"
                max="50"
                step="1"
                @input="handleElementPropChange('shadowBlur')"
                style="flex: 1; margin-right: 8px; -webkit-appearance: none; appearance: none; width: 100%; height: 6px; background: #f0f2f5; border-radius: 3px; outline: none; cursor: pointer;"
            />
            <input
                class="form-input w-1-4"
                v-model.number="elementShadowBlur"
                placeholder="模糊度"
                @blur="handleElementPropChange('shadowBlur')"
                @keyup.enter="handleElementPropChange('shadowBlur')"
                oninput="value=value.replace(/\D/g,'');if(value<0)value=0"
                style="width: 60px;"
            />
          </div>
        </div>

        <div class="form-item">
          <div class="form-label">阴影偏移</div>
          <!-- X偏移 -->
          <div style="display: flex; align-items: center; width: 100%; margin-bottom: 8px;">
            <input
                type="range"
                v-model.number="elementShadowOffsetX"
                min="-50"
                max="50"
                step="1"
                @input="handleElementPropChange('shadowOffsetX')"
                style="flex: 1; margin-right: 8px; -webkit-appearance: none; appearance: none; width: 100%; height: 6px; background: #f0f2f5; border-radius: 3px; outline: none; cursor: pointer;"
            />
            <input
                class="form-input w-1-4"
                v-model.number="elementShadowOffsetX"
                placeholder="X偏移"
                @blur="handleElementPropChange('shadowOffsetX')"
                @keyup.enter="handleElementPropChange('shadowOffsetX')"
                oninput="value=value.replace(/[^-\d]/g,'');if(value === '-') value = ''"
                style="width: 60px;"
            />
          </div>
          <!-- Y偏移 -->
          <div style="display: flex; align-items: center; width: 100%;">
            <input
                type="range"
                v-model.number="elementShadowOffsetY"
                min="-50"
                max="50"
                step="1"
                @input="handleElementPropChange('shadowOffsetY')"
                style="flex: 1; margin-right: 8px; -webkit-appearance: none; appearance: none; width: 100%; height: 6px; background: #f0f2f5; border-radius: 3px; outline: none; cursor: pointer;"
            />
            <input
                class="form-input w-1-4"
                v-model.number="elementShadowOffsetY"
                placeholder="Y偏移"
                @blur="handleElementPropChange('shadowOffsetY')"
                @keyup.enter="handleElementPropChange('shadowOffsetY')"
                oninput="value=value.replace(/[^-\d]/g,'');if(value === '-') value = ''"
                style="width: 60px;"
            />
          </div>
        </div>

        <!-- 内阴影 -->
        <div class="form-item">
          <div class="form-label">内阴影</div>
          <ColorPicker 
            v-model="elementInnerShadowColor"
            @update:modelValue="handleElementPropChange('innerShadowColor')"
            style="width: 100%; margin-bottom: 8px;"
          />
          <div style="display: flex; align-items: center; width: 100%;">
            <input
                type="range"
                v-model.number="elementInnerShadowBlur"
                min="0"
                max="50"
                step="1"
                @input="handleElementPropChange('innerShadowBlur')"
                style="flex: 1; margin-right: 8px; -webkit-appearance: none; appearance: none; width: 100%; height: 6px; background: #f0f2f5; border-radius: 3px; outline: none; cursor: pointer;"
            />
            <input
                class="form-input w-1-4"
                v-model.number="elementInnerShadowBlur"
                placeholder="模糊度"
                @blur="handleElementPropChange('innerShadowBlur')"
                @keyup.enter="handleElementPropChange('innerShadowBlur')"
                oninput="value=value.replace(/\D/g,'');if(value<0)value=0"
                style="width: 60px;"
            />
          </div>
        </div>

        <div class="form-item">
          <div class="form-label">内阴影偏移</div>
          <div style="display: flex; align-items: center; width: 100%; margin-bottom: 8px;">
            <input
                type="range"
                v-model.number="elementInnerShadowOffsetX"
                min="-50"
                max="50"
                step="1"
                @input="handleElementPropChange('innerShadowOffsetX')"
                style="flex: 1; margin-right: 8px; -webkit-appearance: none; appearance: none; width: 100%; height: 6px; background: #f0f2f5; border-radius: 3px; outline: none; cursor: pointer;"
            />
            <input
                class="form-input w-1-4"
                v-model.number="elementInnerShadowOffsetX"
                placeholder="X偏移"
                @blur="handleElementPropChange('innerShadowOffsetX')"
                @keyup.enter="handleElementPropChange('innerShadowOffsetX')"
                oninput="value=value.replace(/[^-\d]/g,'');if(value === '-') value = ''"
                style="width: 60px;"
            />
          </div>
          <div style="display: flex; align-items: center; width: 100%;">
            <input
                type="range"
                v-model.number="elementInnerShadowOffsetY"
                min="-50"
                max="50"
                step="1"
                @input="handleElementPropChange('innerShadowOffsetY')"
                style="flex: 1; margin-right: 8px; -webkit-appearance: none; appearance: none; width: 100%; height: 6px; background: #f0f2f5; border-radius: 3px; outline: none; cursor: pointer;"
            />
            <input
                class="form-input w-1-4"
                v-model.number="elementInnerShadowOffsetY"
                placeholder="Y偏移"
                @blur="handleElementPropChange('innerShadowOffsetY')"
                @keyup.enter="handleElementPropChange('innerShadowOffsetY')"
                oninput="value=value.replace(/[^-\d]/g,'');if(value === '-') value = ''"
                style="width: 60px;"
            />
          </div>
        </div>
      </div>

      <div class="divider"></div>

      <!-- 元素快捷操作 -->
      <div class="form-item btn-group">
        <button class="form-btn secondary" @click="$emit('element-center', activeLayerId, 'horizontal')">水平居中</button>
        <button class="form-btn secondary" @click="$emit('element-center', activeLayerId, 'vertical')">垂直居中</button>
      </div>
      <div class="form-item btn-group">
        <button class="form-btn secondary" @click="$emit('element-reset', activeLayerId)">重置样式</button>
        <button class="form-btn primary" @click="$emit('element-center', activeLayerId, 'both')">居中画布</button>
      </div>
    </div>

    <!-- 兜底空状态 -->
    <div v-else class="empty-state">
      <div class="empty-icon">⚙️</div>
      <div>请选中图层进行设置</div>
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits, ref, watch, computed } from 'vue'
import './right-common.scss'
import ColorPicker from '../common/ColorPicker.vue'

// 测试颜色变量
const testColor = ref('#000000')

// 接收App.vue传递的Props（画布/元素实时状态）
const props = defineProps({
  // 选中的图层ID
  activeLayerId: {
    type: [String, Number],
    default: 'background',
    required: true
  },
  // 画布基础信息
  canvasConfig: {
    type: Object,
    default: () => ({ width: 800, height: 600, bgColor: '#FFFFFF', visible: true }),
    required: true
  },
  // 选中的元素详情（Fabric对象简化版）
  activeElement: {
    type: Object,
    default: null
  },
  // 所有图层列表
  layers: {
    type: Array,
    default: () => []
  }
})

// 定义触发至App.vue的事件（所有设置操作由App.vue处理Fabric逻辑）
const emit = defineEmits([
  // 画布设置
  'set-canvas-size',    // 修改画布尺寸
  'set-canvas-bg',      // 设置画布背景
  'select-canvas-bg-image', // 选择图片背景
  'toggle-canvas-visible',  // 切换画布可见性
  'save-canvas-config', // 保存画布配置
  'reset-canvas',       // 重置画布
  // 元素设置
  'update-element-prop',// 更新元素属性
  'toggle-element-lock',// 锁定/解锁元素
  'element-center',     // 元素居中
  'element-reset'       // 重置元素样式
])

// 计算属性：是否为画布设置模式（选中背景/无元素）
const isCanvasMode = computed(() => {
  return props.activeLayerId === 'background' || !props.activeElement
})

// 画布设置响应式状态（同步props，避免直接修改）
const canvasWidth = ref(props.canvasConfig.width)
const canvasHeight = ref(props.canvasConfig.height)
const canvasBgColor = ref(props.canvasConfig.bgColor)
const isCanvasVisible = ref(props.canvasConfig.visible)

// 元素设置响应式状态（同步props，差异化适配）
const elementX = ref(0)
const elementY = ref(0)
const elementWidth = ref(0)
const elementHeight = ref(0)
const elementRotate = ref(0)
const elementOpacity = ref(100)
const elementBlendMode = ref('source-over')
// 文字专属
const elementFontFamily = ref('Microsoft YaHei')
const elementFontSize = ref(16)
const elementFontWeight = ref('400')
const elementItalic = ref(false)
const elementUnderline = ref(false)
const elementLineThrough = ref(false)
const elementColor = ref('#1D2129')
const elementTextAlign = ref('left')
const elementLineHeight = ref(1)
const elementCharacterSpacing = ref(0)
const elementTextContent = ref('')
const elementTextWrap = ref('wrap')
const elementOverflow = ref('visible')
const elementPaddingTop = ref(0)
const elementPaddingRight = ref(0)
const elementPaddingBottom = ref(0)
const elementPaddingLeft = ref(0)
const elementTextStroke = ref('transparent')
const elementTextStrokeWidth = ref(0)
const elementShadowColor = ref('transparent')
const elementShadowBlur = ref(0)
const elementShadowOffsetX = ref(0)
const elementShadowOffsetY = ref(0)
const elementInnerShadowColor = ref('transparent')
const elementInnerShadowBlur = ref(0)
const elementInnerShadowOffsetX = ref(0)
const elementInnerShadowOffsetY = ref(0)
// 形状专属
const elementFill = ref('#FFFFFF')
const elementStroke = ref('#FF4D29')
const elementStrokeWidth = ref(1)
const elementStrokeDashArray = ref('null')
const elementBackgroundColor = ref('transparent')

// 根据元素类型返回友好名称
const getElementName = (type) => {
  const nameMap = {
    text: '文字',
    'i-text': '文字',
    rect: '矩形',
    circle: '圆形',
    triangle: '三角形',
    line: '直线',
    arrow: '右箭头',
    leftArrow: '左箭头',
    upArrow: '上箭头',
    downArrow: '下箭头',
    doubleArrow: '双箭头',
    dashedLine: '虚线',
    ellipse: '椭圆',
    ring: '环形',
    diamond: '菱形',
    pentagon: '五边形',
    hexagon: '六边形',
    star: '星形',
    heart: '心形',
    cloud: '云朵',
    roundedRect: '圆角矩形',
    parallelogram: '平行四边形',
    trapezoid: '梯形',
    wave: '波浪线',
    image: '图片',
    qr: '二维码',
    barcode: '条形码'
  }
  return nameMap[type] || '元素'
}



// 画布尺寸修改：触发事件至App.vue
const handleCanvasSizeChange = () => {
  if (!canvasWidth.value || !canvasHeight.value) return
  emit('set-canvas-size', { width: canvasWidth.value, height: canvasHeight.value })
}

// 重置画布：确认弹窗
const handleResetCanvas = () => {
  if (confirm('确定要重置画布吗？将恢复为默认尺寸和背景！')) {
    emit('reset-canvas')
  }
}

// 打印JSON数据
const handlePrintJSON = () => {
  const elementData = {
    type: props.activeElement?.type,
    text: elementTextContent.value,
    fontFamily: elementFontFamily.value,
    fontSize: elementFontSize.value,
    fontWeight: elementFontWeight.value,
    fontStyle: elementItalic.value ? 'italic' : 'normal',
    underline: elementUnderline.value,
    lineThrough: elementLineThrough.value,
    fill: elementColor.value,
    stroke: elementTextStroke.value,
    strokeWidth: elementTextStrokeWidth.value,
    textAlign: elementTextAlign.value,
    lineHeight: elementLineHeight.value,
    characterSpacing: elementCharacterSpacing.value,
    textWrap: elementTextWrap.value,
    overflow: elementOverflow.value,
    paddingTop: elementPaddingTop.value,
    paddingRight: elementPaddingRight.value,
    paddingBottom: elementPaddingBottom.value,
    paddingLeft: elementPaddingLeft.value,
    shadowColor: elementShadowColor.value,
    shadowBlur: elementShadowBlur.value,
    shadowOffsetX: elementShadowOffsetX.value,
    shadowOffsetY: elementShadowOffsetY.value,
    innerShadowColor: elementInnerShadowColor.value,
    innerShadowBlur: elementInnerShadowBlur.value,
    innerShadowOffsetX: elementInnerShadowOffsetX.value,
    innerShadowOffsetY: elementInnerShadowOffsetY.value,
    globalCompositeOperation: elementBlendMode.value
  }
  console.log('Element JSON:', JSON.stringify(elementData, null, 2))
  alert('JSON数据已打印到控制台')
}

// 更新元素属性：统一触发事件，传递属性名和值
const handleSliderClick = (event, prop, min, max) => {
  const target = event.currentTarget
  const rect = target.getBoundingClientRect()
  const clickX = event.clientX - rect.left
  const percentage = clickX / rect.width
  const value = Math.round(percentage * (max - min) + min)
  
  if (prop === 'shadowOffsetX') {
    elementShadowOffsetX.value = value
  } else if (prop === 'shadowOffsetY') {
    elementShadowOffsetY.value = value
  } else if (prop === 'innerShadowBlur') {
    elementInnerShadowBlur.value = value
  } else if (prop === 'innerShadowOffsetX') {
    elementInnerShadowOffsetX.value = value
  } else if (prop === 'innerShadowOffsetY') {
    elementInnerShadowOffsetY.value = value
  }
  
  handleElementPropChange(prop)
}



const handleElementPropChange = (prop) => {
  if (!props.activeElement) return
  let value = null
  // 根据属性名映射值（处理特殊属性：如加粗对应fontWeight=700）
  switch (prop) {
    case 'left': value = elementX.value; break
    case 'top': value = elementY.value; break
    case 'width': value = elementWidth.value; break
    case 'height': value = elementHeight.value; break
    case 'angle': value = elementRotate.value; break
    case 'opacity': value = elementOpacity.value / 100; break // Fabric透明度是0-1
    case 'fontFamily': value = elementFontFamily.value; break
    case 'fontSize': value = elementFontSize.value; break
    case 'fontWeight': value = elementFontWeight.value; break
    case 'fontStyle': value = elementItalic.value ? 'italic' : 'normal'; break
    case 'underline': value = elementUnderline.value; break
    case 'lineThrough': value = elementLineThrough.value; break
    case 'fill': value = (props.activeElement.type === 'text' || props.activeElement.type === 'i-text') ? elementColor.value : elementFill.value; break
    case 'stroke': value = (props.activeElement.type === 'text' || props.activeElement.type === 'i-text') ? elementTextStroke.value : elementStroke.value; break
    case 'strokeWidth': value = (props.activeElement.type === 'text' || props.activeElement.type === 'i-text') ? elementTextStrokeWidth.value : elementStrokeWidth.value; break
    case 'strokeDashArray': value = elementStrokeDashArray.value === 'null' ? null : JSON.parse(elementStrokeDashArray.value); break
    case 'backgroundColor': value = elementBackgroundColor.value; break
    case 'textAlign': value = elementTextAlign.value; break
    case 'lineHeight': value = elementLineHeight.value; break
    case 'characterSpacing': value = elementCharacterSpacing.value; break
    case 'text': value = elementTextContent.value; break
    case 'textWrap': value = elementTextWrap.value; break
    case 'overflow': value = elementOverflow.value; break
    case 'paddingTop': value = elementPaddingTop.value; break
    case 'paddingRight': value = elementPaddingRight.value; break
    case 'paddingBottom': value = elementPaddingBottom.value; break
    case 'paddingLeft': value = elementPaddingLeft.value; break
    case 'shadowColor': value = elementShadowColor.value; break
    case 'shadowBlur': value = elementShadowBlur.value; break
    case 'shadowOffsetX': value = elementShadowOffsetX.value; break
    case 'shadowOffsetY': value = elementShadowOffsetY.value; break
    case 'innerShadowColor': value = elementInnerShadowColor.value; break
    case 'innerShadowBlur': value = elementInnerShadowBlur.value; break
    case 'innerShadowOffsetX': value = elementInnerShadowOffsetX.value; break
    case 'innerShadowOffsetY': value = elementInnerShadowOffsetY.value; break
    case 'globalCompositeOperation': value = elementBlendMode.value; break
    default: return
  }
  // 构造要传递的属性对象，只包含当前更新的属性
  const updateProps = {}
  updateProps[prop] = value
  console.log('触发更新元素属性：', updateProps)
  emit('update-element-prop', updateProps)
}

// 监听画布配置变化，同步本地状态（App.vue修改后反向更新）
watch(
    () => props.canvasConfig,
    (newConfig) => {
      canvasWidth.value = newConfig.width
      canvasHeight.value = newConfig.height
      canvasBgColor.value = newConfig.bgColor
      isCanvasVisible.value = newConfig.visible
    },
    { deep: true }
)

// 监听选中元素变化，初始化元素设置状态（核心联动逻辑）
watch(
    () => props.activeElement,
    (newElement) => {
      if (!newElement) return
      // 通用属性初始化
      elementX.value = Math.round(newElement.left) || 0
      elementY.value = Math.round(newElement.top) || 0
      elementWidth.value = Math.round(newElement.width) || 0
      elementHeight.value = Math.round(newElement.height) || 0
      elementRotate.value = Math.round(newElement.angle) || 0
      elementOpacity.value = Math.round((newElement.opacity || 1) * 100) || 100
      elementBlendMode.value = newElement.globalCompositeOperation || 'source-over'
      // 文字专属属性初始化
      if (newElement.type === 'text' || newElement.type === 'i-text') {
        elementFontFamily.value = newElement.fontFamily || 'Microsoft YaHei'
        elementFontSize.value = newElement.fontSize || 16
        elementFontWeight.value = newElement.fontWeight || '400'
        elementItalic.value = newElement.fontStyle === 'italic'
        elementUnderline.value = newElement.underline || false
        elementLineThrough.value = newElement.lineThrough || false
        elementColor.value = newElement.fill || '#1D2129'
        elementTextAlign.value = newElement.textAlign || 'left'
        elementLineHeight.value = newElement.lineHeight || 1
        elementCharacterSpacing.value = newElement.characterSpacing || 0
        elementTextContent.value = newElement.text || ''
        elementTextWrap.value = newElement.textWrap || 'wrap'
        elementOverflow.value = newElement.overflow || 'visible'
        elementPaddingTop.value = newElement.paddingTop || 0
        elementPaddingRight.value = newElement.paddingRight || 0
        elementPaddingBottom.value = newElement.paddingBottom || 0
        elementPaddingLeft.value = newElement.paddingLeft || 0
        elementTextStroke.value = newElement.stroke || 'transparent'
        elementTextStrokeWidth.value = newElement.strokeWidth || 0
        elementShadowColor.value = newElement.shadow?.color || 'transparent'
        elementShadowBlur.value = newElement.shadow?.blur || 0
        elementShadowOffsetX.value = newElement.shadow?.offsetX || 0
        elementShadowOffsetY.value = newElement.shadow?.offsetY || 0
        elementInnerShadowColor.value = newElement.innerShadow?.color || 'transparent'
        elementInnerShadowBlur.value = newElement.innerShadow?.blur || 0
        elementInnerShadowOffsetX.value = newElement.innerShadow?.offsetX || 0
        elementInnerShadowOffsetY.value = newElement.innerShadow?.offsetY || 0
      }
      // 形状和图片专属属性初始化
      if (['rect','circle','triangle','line','arrow','ellipse','ring','leftArrow','upArrow','downArrow','doubleArrow','dashedLine','diamond','pentagon','hexagon','star','heart','cloud','roundedRect','parallelogram','trapezoid','wave','image'].includes(newElement.type)) {
        elementFill.value = newElement.fill || '#FFFFFF'
        elementStroke.value = newElement.stroke || '#FF4D29'
        elementStrokeWidth.value = newElement.strokeWidth || 1
        elementStrokeDashArray.value = newElement.strokeDashArray ? JSON.stringify(newElement.strokeDashArray) : 'null'
        elementShadowColor.value = newElement.shadow?.color || 'transparent'
        elementShadowBlur.value = newElement.shadow?.blur || 0
        elementShadowOffsetX.value = newElement.shadow?.offsetX || 0
        elementShadowOffsetY.value = newElement.shadow?.offsetY || 0
        elementInnerShadowColor.value = newElement.innerShadow?.color || 'transparent'
        elementInnerShadowBlur.value = newElement.innerShadow?.blur || 0
        elementInnerShadowOffsetX.value = newElement.innerShadow?.offsetX || 0
        elementInnerShadowOffsetY.value = newElement.innerShadow?.offsetY || 0
      }
      // 文字元素背景颜色初始化
      if (newElement.type === 'i-text' || newElement.type === 'text') {
        elementBackgroundColor.value = newElement.backgroundColor || 'transparent'
      }
    },
    { deep: true, immediate: true }
)
</script>

<style scoped>
.style-btn.active {
  background-color: #165dff !important;
  color: white !important;
  border-color: #165dff !important;
}

.form-slider {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 6px;
  background: #f0f2f5;
  border-radius: 3px;
  outline: none;
  cursor: pointer;
  position: relative;
  z-index: 1;
}

.form-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  background: #165dff;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.2s ease;
}

.form-slider::-webkit-slider-thumb:hover {
  transform: scale(1.1);
  background: #0d47a1;
}

.form-slider::-moz-range-thumb {
  width: 16px;
  height: 16px;
  background: #165dff;
  border-radius: 50%;
  cursor: pointer;
  border: none;
  transition: all 0.2s ease;
}

.form-slider::-moz-range-thumb:hover {
  transform: scale(1.1);
  background: #0d47a1;
}
</style>
