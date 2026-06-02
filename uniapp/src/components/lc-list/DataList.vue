<template>
  <view class="data-list">
    <!-- 搜索栏 -->
    <view v-if="showSearch" class="search-bar">
      <input 
        v-model="searchKeyword"
        class="search-input"
        placeholder="搜索..."
        @confirm="handleSearch"
      />
      <text class="search-btn" @click="handleSearch">搜索</text>
    </view>
    
    <!-- 数据列表 -->
    <scroll-view 
      scroll-y 
      class="list-scroll"
      :refresher-enabled="true"
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
      @scrolltolower="onLoadMore"
    >
      <view v-if="list.length === 0 && !loading" class="empty-state">
        <text class="empty-text">暂无数据</text>
      </view>
      
      <view 
        v-for="item in list" 
        :key="item.id"
        class="list-item card"
        @click="handleItemClick(item)"
      >
        <view class="item-header">
          <text class="item-title">{{ getItemTitle(item) }}</text>
          <text v-if="item.status" class="item-status" :style="{ color: getStatusColor(item.status) }">
            {{ getStatusLabel(item.status) }}
          </text>
        </view>
        <view class="item-body">
          <view v-for="col in displayColumns" :key="col.field" class="item-field">
            <text class="field-label">{{ col.title }}:</text>
            <text class="field-value">{{ formatValue(item[col.field], col) }}</text>
          </view>
        </view>
        <view class="item-actions">
          <text v-if="showShare" class="action-btn share" @click.stop="handleShare(item)">分享</text>
          <text v-if="showEdit" class="action-btn edit" @click.stop="handleEdit(item)">编辑</text>
          <text v-if="showDelete" class="action-btn delete" @click.stop="handleDelete(item)">删除</text>
        </view>
      </view>
      
      <!-- 加载更多 -->
      <view v-if="loading" class="loading-more">
        <text>加载中...</text>
      </view>
      <view v-else-if="!hasMore && list.length > 0" class="no-more">
        <text>没有更多数据了</text>
      </view>
    </scroll-view>
    
    <!-- 底部新增按钮 -->
    <view v-if="showAdd" class="fab-btn" @click="handleAdd">
      <text class="fab-icon">+</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { STATUS_COLORS } from '../../utils/constants';
import { platformShare } from '../../utils/platform';

const props = defineProps({
  columns: { type: Array, default: () => [] },
  list: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  hasMore: { type: Boolean, default: false },
  showSearch: { type: Boolean, default: true },
  showAdd: { type: Boolean, default: true },
  showEdit: { type: Boolean, default: true },
  showDelete: { type: Boolean, default: true },
  showShare: { type: Boolean, default: false },
  titleField: { type: String, default: '' }
});

const emit = defineEmits(['refresh', 'load-more', 'item-click', 'add', 'edit', 'delete', 'search']);

const refreshing = ref(false);
const searchKeyword = ref('');

// 显示的列（排除id和系统字段）
const displayColumns = computed(() => {
  return props.columns.filter(col => {
    return col.field !== 'id' && 
           !['created_at','updated_at','created_by','updated_by','deleted_at','version'].includes(col.field);
  }).slice(0, 4); // 最多显示4个字段
});

function getItemTitle(item) {
  if (props.titleField && item[props.titleField]) {
    return item[props.titleField];
  }
  // 自动找一个有意义的字段作为标题
  const candidates = ['product_name', 'supplier_name', 'customer_name', 'order_no', 'name', 'title', 'code'];
  for (const key of candidates) {
    if (item[key]) return item[key];
  }
  return `ID: ${item.id}`;
}

function getStatusColor(status) {
  return STATUS_COLORS[status] || '#999';
}

function getStatusLabel(status) {
  const labels = {
    active: '启用', inactive: '停用', pending: '待审核',
    approved: '已通过', rejected: '已驳回', draft: '草稿',
    completed: '已完成', cancelled: '已取消'
  };
  return labels[status] || status;
}

function formatValue(value, col) {
  if (value === null || value === undefined) return '-';
  
  if (col.type === 'decimal' && typeof value === 'number') {
    return '¥' + value.toFixed(2);
  }
  
  if (col.type === 'boolean') {
    return value ? '是' : '否';
  }
  
  if (col.type === 'reference' && col.refDisplay) {
    // 关联字段显示值（如果有__display后缀）
    return value;
  }
  
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  
  return String(value);
}

function onRefresh() {
  refreshing.value = true;
  emit('refresh', () => {
    refreshing.value = false;
  });
}

function onLoadMore() {
  if (props.loading || !props.hasMore) return;
  emit('load-more');
}

function handleSearch() {
  emit('search', searchKeyword.value);
}

function handleItemClick(item) {
  emit('item-click', item);
}

function handleAdd() {
  emit('add');
}

function handleEdit(item) {
  emit('edit', item);
}

function handleDelete(item) {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这条记录吗？',
    success: (res) => {
      if (res.confirm) {
        emit('delete', item);
      }
    }
  });
}

function handleShare(item) {
  const shareData = platformShare({
    title: getItemTitle(item),
    path: `/pages/detail/detail?id=${item.id}&entity=${item.entity_name || ''}`
  });
  // #ifdef MP-WEIXIN
  uni.showShareMenu({ withShareTicket: true });
  // #endif
  // #ifndef MP-WEIXIN
  uni.showToast({ title: '分享功能仅在小程序中可用', icon: 'none' });
  // #endif
  emit('share', item, shareData);
}
</script>

<style scoped>
.data-list {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.search-bar {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  background: #fff;
  border-bottom: 1px solid #eee;
}

.search-input {
  flex: 1;
  height: 36px;
  padding: 0 12px;
  background: #f5f5f5;
  border-radius: 18px;
  font-size: 14px;
}

.search-btn {
  margin-left: 10px;
  color: #2979ff;
  font-size: 14px;
}

.list-scroll {
  flex: 1;
  padding-bottom: 60px;
}

.empty-state {
  padding: 60px 20px;
  text-align: center;
}

.empty-text {
  color: #999;
  font-size: 14px;
}

.list-item {
  margin: 8px;
  padding: 12px;
}

.item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.item-title {
  font-size: 15px;
  font-weight: bold;
  color: #333;
}

.item-status {
  font-size: 12px;
  padding: 2px 8px;
  background: #f5f5f5;
  border-radius: 10px;
}

.item-body {
  display: flex;
  flex-wrap: wrap;
}

.item-field {
  width: 50%;
  margin-bottom: 6px;
}

.field-label {
  font-size: 12px;
  color: #999;
}

.field-value {
  font-size: 13px;
  color: #333;
  margin-left: 4px;
}

.item-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #f5f5f5;
}

.action-btn {
  font-size: 13px;
  padding: 4px 12px;
  margin-left: 8px;
  border-radius: 4px;
}

.action-btn.edit {
  color: #2979ff;
  background: #e6f0ff;
}

.action-btn.delete {
  color: #e43d33;
  background: #ffe6e6;
}

.action-btn.share {
  color: #07c160;
  background: #e6f7ef;
}

.loading-more, .no-more {
  text-align: center;
  padding: 16px;
  color: #999;
  font-size: 13px;
}

.fab-btn {
  position: fixed;
  right: 20px;
  bottom: 80px;
  width: 52px;
  height: 52px;
  background: #2979ff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(41, 121, 255, 0.4);
  z-index: 100;
}

.fab-icon {
  color: #fff;
  font-size: 28px;
  font-weight: bold;
}
</style>
