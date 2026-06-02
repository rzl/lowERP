<template>
  <view class="dynamic-form">
    <view v-for="(section, sIdx) in sections" :key="sIdx" class="form-section card">
      <view v-if="section.title" class="section-title">{{ section.title }}</view>
      <view class="form-grid" :style="gridStyle(section.columns || 2)">
        <view 
          v-for="field in section.fields" 
          :key="field.name"
          class="form-item"
          :style="{ width: (field.span || 12) / 24 * 100 + '%' }"
        >
          <text class="form-label" v-if="field.label">
            {{ field.label }}
            <text v-if="field.required" class="required">*</text>
          </text>
          
          <!-- 输入框 -->
          <view v-if="['string','phone','email','barcode'].includes(field.type)" class="input-with-action">
            <input 
              v-model="formData[field.name]"
              class="form-input"
              :type="inputType(field.type)"
              :placeholder="field.placeholder || `请输入${field.label}`"
              :disabled="isDisabled || field.disabled"
              @blur="validateField(field)"
            />
            <!-- 条码字段扫码按钮（小程序） -->
            <!-- #ifdef MP-WEIXIN -->
            <text 
              v-if="field.type === 'barcode' && !isDisabled" 
              class="scan-btn"
              @click="handleScan(field)"
            >扫码</text>
            <!-- #endif -->
          </view>
          
          <!-- 数字输入 -->
          <input 
            v-else-if="['integer','decimal'].includes(field.type)"
            v-model.number="formData[field.name]"
            class="form-input"
            type="digit"
            :placeholder="field.placeholder || `请输入${field.label}`"
            :disabled="isDisabled"
            @blur="validateField(field)"
          />
          
          <!-- 多行文本 -->
          <textarea 
            v-else-if="field.type === 'text'"
            v-model="formData[field.name]"
            class="form-textarea"
            :placeholder="field.placeholder || `请输入${field.label}`"
            :disabled="isDisabled"
            :auto-height="true"
          />
          
          <!-- 下拉选择 -->
          <picker 
            v-else-if="field.type === 'enum'"
            :value="getOptionIndex(field)"
            :range="field.options || []"
            range-key="label"
            :disabled="isDisabled"
            @change="handlePickerChange($event, field)"
          >
            <view class="form-picker" :class="{ 'picker-placeholder': !formData[field.name] }">
              {{ getOptionLabel(field) || field.placeholder || `请选择${field.label}` }}
            </view>
          </picker>
          
          <!-- 开关 -->
          <switch 
            v-else-if="field.type === 'boolean'"
            :checked="!!formData[field.name]"
            :disabled="isDisabled"
            @change="handleSwitchChange($event, field)"
          />
          
          <!-- 日期选择 -->
          <picker 
            v-else-if="['date','datetime'].includes(field.type)"
            mode="date"
            :value="formData[field.name] || ''"
            :disabled="isDisabled"
            @change="handleDateChange($event, field)"
          >
            <view class="form-picker" :class="{ 'picker-placeholder': !formData[field.name] }">
              {{ formData[field.name] || field.placeholder || `请选择${field.label}` }}
            </view>
          </picker>
          
          <!-- 关联选择 -->
          <view 
            v-else-if="field.type === 'reference'"
            class="form-picker"
            :class="{ 'picker-placeholder': !formData[field.name] }"
            @click="handleReferenceClick(field)"
          >
            {{ formData[field.name + '__display'] || formData[field.name] || field.placeholder || `请选择${field.label}` }}
          </view>
          
          <!-- 图片上传 -->
          <view v-else-if="field.type === 'image'" class="image-uploader">
            <view v-if="formData[field.name]" class="image-preview">
              <image :src="formData[field.name]" mode="aspectFill" class="preview-img" />
              <text class="delete-btn" @click="removeImage(field)">×</text>
            </view>
            <view v-else class="upload-btn" @click="chooseImage(field)">
              <text class="upload-icon">+</text>
              <text class="upload-text">上传图片</text>
            </view>
          </view>
          
          <!-- 其他类型默认input -->
          <input 
            v-else
            v-model="formData[field.name]"
            class="form-input"
            :placeholder="field.placeholder || `请输入${field.label}`"
            :disabled="isDisabled"
          />
          
          <!-- 错误提示 -->
          <text v-if="errors[field.name]" class="error-text">{{ errors[field.name] }}</text>
        </view>
      </view>
    </view>
    
    <!-- 提交按钮 -->
    <view v-if="!isDisabled" class="form-actions">
      <button class="btn-submit" @click="handleSubmit">{{ submitText }}</button>
      <button v-if="showCancel" class="btn-cancel" @click="handleCancel">取消</button>
    </view>
  </view>
</template>

<script setup>
import { ref, watch, computed } from 'vue';
import { platformChooseImage, platformScan, isWeixin } from '../../utils/platform';

const props = defineProps({
  fields: { type: Array, default: () => [] },
  modelValue: { type: Object, default: () => ({}) },
  mode: { type: String, default: 'create' }, // create / edit / view
  submitText: { type: String, default: '保存' },
  showCancel: { type: Boolean, default: true }
});

const emit = defineEmits(['update:modelValue', 'submit', 'cancel', 'field-change']);

const formData = ref({ ...props.modelValue });
const errors = ref({});

const isDisabled = computed(() => props.mode === 'view');

// 将平铺字段按section分组
const sections = computed(() => {
  const groups = {};
  props.fields.forEach(field => {
    const section = field.section || '基本信息';
    if (!groups[section]) groups[section] = [];
    groups[section].push(field);
  });
  
  return Object.entries(groups).map(([title, fields]) => ({
    title,
    fields: fields.sort((a, b) => (a.sort || 0) - (b.sort || 0)),
    columns: 2
  }));
});

watch(() => props.modelValue, (val) => {
  formData.value = { ...val };
}, { deep: true });

watch(formData, (val) => {
  emit('update:modelValue', val);
}, { deep: true });

function gridStyle(columns) {
  return {
    display: 'flex',
    flexWrap: 'wrap'
  };
}

function inputType(type) {
  const map = { phone: 'number', email: 'text', barcode: 'text' };
  return map[type] || 'text';
}

function getOptionIndex(field) {
  const options = field.options || [];
  return options.findIndex(o => o.value === formData.value[field.name]);
}

function getOptionLabel(field) {
  const options = field.options || [];
  const opt = options.find(o => o.value === formData.value[field.name]);
  return opt?.label;
}

function handlePickerChange(e, field) {
  const options = field.options || [];
  const index = e.detail.value;
  formData.value[field.name] = options[index]?.value;
  emit('field-change', field.name, formData.value[field.name]);
}

function handleSwitchChange(e, field) {
  formData.value[field.name] = e.detail.value;
  emit('field-change', field.name, e.detail.value);
}

function handleDateChange(e, field) {
  formData.value[field.name] = e.detail.value;
  emit('field-change', field.name, e.detail.value);
}

function handleReferenceClick(field) {
  // TODO: 弹窗选择关联记录
  uni.showToast({ title: '关联选择待实现', icon: 'none' });
}

async function chooseImage(field) {
  try {
    const paths = await platformChooseImage({ count: 1 });
    if (paths && paths.length > 0) {
      formData.value[field.name] = paths[0];
      emit('field-change', field.name, paths[0]);
    }
  } catch (err) {
    console.error('选择图片失败', err);
    uni.showToast({ title: '选择图片失败', icon: 'none' });
  }
}

// 条码扫码
async function handleScan(field) {
  try {
    const result = await platformScan();
    formData.value[field.name] = result;
    emit('field-change', field.name, result);
  } catch (err) {
    console.error('扫码失败', err);
    uni.showToast({ title: err.message || '扫码失败', icon: 'none' });
  }
}

function removeImage(field) {
  formData.value[field.name] = null;
}

function validateField(field) {
  const value = formData.value[field.name];
  
  if (field.required && (value === undefined || value === null || value === '')) {
    errors.value[field.name] = `${field.label}不能为空`;
    return false;
  }
  
  if (field.type === 'email' && value) {
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(value)) {
      errors.value[field.name] = '邮箱格式不正确';
      return false;
    }
  }
  
  if (field.type === 'phone' && value) {
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(value)) {
      errors.value[field.name] = '手机号格式不正确';
      return false;
    }
  }
  
  delete errors.value[field.name];
  return true;
}

function validateAll() {
  let valid = true;
  props.fields.forEach(field => {
    if (!validateField(field)) valid = false;
  });
  return valid;
}

function handleSubmit() {
  if (!validateAll()) {
    uni.showToast({ title: '请检查表单填写', icon: 'none' });
    return;
  }
  emit('submit', formData.value);
}

function handleCancel() {
  emit('cancel');
}
</script>

<style scoped>
.dynamic-form {
  padding-bottom: 20px;
}

.form-section {
  margin: 8px;
}

.section-title {
  font-size: 15px;
  font-weight: bold;
  color: #333;
  margin-bottom: 12px;
  padding-left: 8px;
  border-left: 3px solid #2979ff;
}

.form-grid {
  display: flex;
  flex-wrap: wrap;
}

.form-item {
  padding: 6px;
  box-sizing: border-box;
}

.form-label {
  display: block;
  font-size: 13px;
  color: #666;
  margin-bottom: 6px;
}

.required {
  color: #e43d33;
}

.form-input {
  width: 100%;
  height: 36px;
  padding: 0 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  background: #fff;
  box-sizing: border-box;
}

.form-textarea {
  width: 100%;
  min-height: 80px;
  padding: 8px 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  background: #fff;
  box-sizing: border-box;
}

.form-picker {
  width: 100%;
  height: 36px;
  padding: 0 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  background: #fff;
  line-height: 36px;
  box-sizing: border-box;
}

.picker-placeholder {
  color: #999;
}

.error-text {
  font-size: 11px;
  color: #e43d33;
  margin-top: 4px;
}

.form-actions {
  margin: 16px 8px;
  display: flex;
  gap: 12px;
}

.btn-submit {
  flex: 1;
  height: 42px;
  line-height: 42px;
  background: #2979ff;
  color: #fff;
  border-radius: 4px;
  font-size: 15px;
  border: none;
}

.btn-cancel {
  flex: 1;
  height: 42px;
  line-height: 42px;
  background: #f5f5f5;
  color: #666;
  border-radius: 4px;
  font-size: 15px;
  border: 1px solid #ddd;
}

.input-with-action {
  display: flex;
  align-items: center;
  gap: 8px;
}

.input-with-action .form-input {
  flex: 1;
}

.scan-btn {
  padding: 6px 12px;
  background: #07c160;
  color: #fff;
  border-radius: 4px;
  font-size: 12px;
  white-space: nowrap;
}

.image-uploader {
  display: flex;
  align-items: center;
}

.image-preview {
  position: relative;
  width: 80px;
  height: 80px;
}

.preview-img {
  width: 80px;
  height: 80px;
  border-radius: 4px;
}

.delete-btn {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 20px;
  height: 20px;
  background: #e43d33;
  color: #fff;
  border-radius: 50%;
  text-align: center;
  line-height: 20px;
  font-size: 14px;
}

.upload-btn {
  width: 80px;
  height: 80px;
  border: 1px dashed #ddd;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #999;
}

.upload-icon {
  font-size: 24px;
}

.upload-text {
  font-size: 11px;
  margin-top: 4px;
}
</style>
