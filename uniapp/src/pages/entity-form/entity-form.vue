<template>
  <view class="entity-form-page">
    <view class="page-header">
      <text class="page-title">{{ pageTitle }}</text>
    </view>
    
    <DynamicForm
      v-if="fields.length > 0"
      :fields="fields"
      v-model="formData"
      :mode="mode"
      :submit-text="mode === 'create' ? '创建' : '保存'"
      @submit="handleSubmit"
      @cancel="handleCancel"
    />
    
    <view v-else class="loading-state">
      <text>加载中...</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import DynamicForm from '../../components/lc-form/DynamicForm.vue';
import { entityApi } from '../../api/entity';
import { metadataApi } from '../../api/metadata';

const entityName = ref('');
const recordId = ref(null);
const mode = ref('create');
const entityInfo = ref(null);
const fields = ref([]);
const formData = ref({});

const pageTitle = computed(() => {
  const action = mode.value === 'create' ? '新建' : '编辑';
  return `${action}${entityInfo.value?.display_name || entityName.value}`;
});

onMounted(() => {
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  const options = currentPage.options || currentPage.$route?.query || {};
  
  entityName.value = options.entityName || '';
  recordId.value = options.id ? parseInt(options.id) : null;
  mode.value = options.mode || (recordId.value ? 'edit' : 'create');
  
  if (entityName.value) {
    loadEntityMeta().then(() => {
      if (recordId.value) {
        loadRecord();
      }
    });
  }
});

async function loadEntityMeta() {
  try {
    const res = await metadataApi.getEntity(entityName.value);
    entityInfo.value = res.data;
    
    fields.value = (res.data.fields || [])
      .filter(f => f.is_form_visible)
      .map(f => ({
        name: f.field_name,
        label: f.display_name,
        type: f.data_type,
        required: f.is_required,
        defaultValue: f.default_value,
        placeholder: f.placeholder,
        options: f.enum_options ? JSON.parse(f.enum_options) : null,
        refEntity: f.ref_entity,
        refDisplay: f.ref_display,
        span: f.form_col_span || 12,
        section: f.form_section || '基本信息',
        sort: f.sort_order || 0
      }));
    
    // 设置默认值
    fields.value.forEach(field => {
      if (field.defaultValue !== undefined && field.defaultValue !== null) {
        formData.value[field.name] = field.defaultValue;
      }
    });
  } catch (err) {
    console.error('加载实体元数据失败', err);
    uni.showToast({ title: '加载配置失败', icon: 'none' });
  }
}

async function loadRecord() {
  try {
    const res = await entityApi.getById(entityName.value, recordId.value);
    formData.value = { ...res.data };
  } catch (err) {
    console.error('加载记录失败', err);
    uni.showToast({ title: '加载记录失败', icon: 'none' });
  }
}

async function handleSubmit(data) {
  try {
    if (mode.value === 'create') {
      await entityApi.create(entityName.value, data);
      uni.showToast({ title: '创建成功', icon: 'success' });
    } else {
      await entityApi.update(entityName.value, recordId.value, data);
      uni.showToast({ title: '更新成功', icon: 'success' });
    }
    
    setTimeout(() => {
      uni.navigateBack();
    }, 800);
  } catch (err) {
    console.error('保存失败', err);
    uni.showToast({ title: err.message || '保存失败', icon: 'none' });
  }
}

function handleCancel() {
  uni.navigateBack();
}
</script>

<style scoped>
.entity-form-page {
  min-height: 100vh;
  background: #f5f5f5;
}

.page-header {
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #eee;
}

.page-title {
  font-size: 17px;
  font-weight: bold;
  color: #333;
}

.loading-state {
  text-align: center;
  padding: 40px;
  color: #999;
}
</style>
