<template>
  <view class="entity-detail-page">
    <view class="page-header">
      <text class="page-title">{{ entityInfo?.display_name || entityName }}详情</text>
    </view>
    
    <view v-if="record" class="detail-content">
      <view class="detail-section card">
        <view class="section-title">基本信息</view>
        <view v-for="field in displayFields" :key="field.field_name" class="detail-row">
          <text class="detail-label">{{ field.display_name }}</text>
          <text class="detail-value">{{ formatValue(record[field.field_name], field) }}</text>
        </view>
      </view>
      
      <view class="detail-actions">
        <button class="btn-edit" @click="handleEdit">编辑</button>
        <button class="btn-delete" @click="handleDelete">删除</button>
      </view>
    </view>
    
    <view v-else class="loading-state">
      <text>加载中...</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { entityApi } from '../../api/entity';
import { metadataApi } from '../../api/metadata';

const entityName = ref('');
const recordId = ref(null);
const entityInfo = ref(null);
const record = ref(null);

const displayFields = computed(() => {
  return (entityInfo.value?.fields || [])
    .filter(f => f.is_list_visible)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
});

onMounted(() => {
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  const options = currentPage.options || currentPage.$route?.query || {};
  
  entityName.value = options.entityName || '';
  recordId.value = options.id ? parseInt(options.id) : null;
  
  if (entityName.value && recordId.value) {
    loadData();
  }
});

async function loadData() {
  try {
    const [entityRes, recordRes] = await Promise.all([
      metadataApi.getEntity(entityName.value),
      entityApi.getById(entityName.value, recordId.value)
    ]);
    
    entityInfo.value = entityRes.data;
    record.value = recordRes.data;
  } catch (err) {
    console.error('加载详情失败', err);
    uni.showToast({ title: '加载失败', icon: 'none' });
  }
}

function formatValue(value, field) {
  if (value === null || value === undefined) return '-';
  
  if (field.data_type === 'decimal' && typeof value === 'number') {
    return '¥' + value.toFixed(2);
  }
  
  if (field.data_type === 'boolean') {
    return value ? '是' : '否';
  }
  
  if (field.enum_options) {
    try {
      const options = JSON.parse(field.enum_options);
      const opt = options.find(o => o.value === value);
      return opt?.label || value;
    } catch {
      return value;
    }
  }
  
  return String(value);
}

function handleEdit() {
  uni.navigateTo({
    url: `/pages/entity-form/entity-form?entityName=${entityName.value}&id=${recordId.value}&mode=edit`
  });
}

function handleDelete() {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这条记录吗？删除后不可恢复。',
    success: async (res) => {
      if (res.confirm) {
        try {
          await entityApi.delete(entityName.value, recordId.value);
          uni.showToast({ title: '删除成功', icon: 'success' });
          setTimeout(() => {
            uni.navigateBack();
          }, 800);
        } catch (err) {
          uni.showToast({ title: '删除失败', icon: 'none' });
        }
      }
    }
  });
}
</script>

<style scoped>
.entity-detail-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 20px;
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

.detail-content {
  padding: 8px;
}

.detail-section {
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

.detail-row {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid #f5f5f5;
}

.detail-row:last-child {
  border-bottom: none;
}

.detail-label {
  font-size: 13px;
  color: #666;
}

.detail-value {
  font-size: 14px;
  color: #333;
  text-align: right;
  flex: 1;
  margin-left: 12px;
}

.detail-actions {
  display: flex;
  gap: 12px;
  margin: 16px 8px;
}

.btn-edit {
  flex: 1;
  height: 42px;
  line-height: 42px;
  background: #2979ff;
  color: #fff;
  border-radius: 4px;
  font-size: 15px;
  border: none;
}

.btn-delete {
  flex: 1;
  height: 42px;
  line-height: 42px;
  background: #ffe6e6;
  color: #e43d33;
  border-radius: 4px;
  font-size: 15px;
  border: 1px solid #ffcdd2;
}

.loading-state {
  text-align: center;
  padding: 40px;
  color: #999;
}
</style>
