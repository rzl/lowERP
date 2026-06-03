<template>
  <view class="index-page">
    <!-- 顶部用户信息 -->
    <view class="user-header">
      <view class="user-info">
        <text class="user-name">{{ userInfo?.realName || userInfo?.username || '未登录' }}</text>
        <text class="user-role">{{ userInfo?.roles?.join(', ') || '' }}</text>
      </view>
    </view>
    
    <!-- 快捷入口 -->
    <view class="quick-actions card">
      <view class="section-title">快捷操作</view>
      <view class="action-grid">
        <view class="action-item" @click="navigateToEntity('product')">
          <view class="action-icon" style="background: #e6f0ff;">📦</view>
          <text class="action-name">商品资料</text>
        </view>
        <view class="action-item" @click="navigateToEntity('supplier')">
          <view class="action-icon" style="background: #fff0e6;">🏪</view>
          <text class="action-name">供应商</text>
        </view>
        <view class="action-item" @click="navigateToEntity('customer')">
          <view class="action-icon" style="background: #e6fff0;">👤</view>
          <text class="action-name">客户</text>
        </view>
        <view class="action-item" @click="navigateToEntity('warehouse')">
          <view class="action-icon" style="background: #f0e6ff;">🏭</view>
          <text class="action-name">仓库</text>
        </view>
      </view>
    </view>
    
    <!-- 菜单列表 -->
    <view class="menu-list card">
      <view class="section-title">功能菜单</view>
      <view v-for="menu in menus" :key="menu.id" class="menu-group">
        <view class="menu-group-title">{{ menu.menu_name }}</view>
        <view v-for="child in menu.children" :key="child.id" class="menu-item" @click="handleMenuClick(child)">
          <text class="menu-icon">{{ getMenuIcon(child.icon) }}</text>
          <text class="menu-name">{{ child.menu_name }}</text>
          <text class="menu-arrow">›</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, onMounted } from 'vue';
import { useUserStore } from '../../store/user';
import { useMetadataStore } from '../../store/metadata';

const userStore = useUserStore();
const metadataStore = useMetadataStore();

const userInfo = computed(() => userStore.userInfo);
const menus = computed(() => metadataStore.menus);

onMounted(() => {
  if (!metadataStore.loaded) {
    metadataStore.loadAll();
  }
});

function navigateToEntity(entityName) {
  uni.navigateTo({
    url: `/pages/entity-list/entity-list?entityName=${entityName}`
  });
}

function getMenuIcon(icon) {
  if (!icon) return '•';
  const map = {
    goods: '📦',
    folder: '📁',
    shop: '🏪',
    user: '👤',
    home: '🏠',
    document: '📄',
    'document-checked': '✅',
    'document-delete': '🗑️',
    database: '🗄️',
    cart: '🛒',
    sell: '💰',
    box: '📦',
    'data-line': '📊',
    bottom: '⬇️',
    top: '⬆️',
    refresh: '🔄',
    search: '🔍',
    money: '💵',
    wallet: '👛',
    plus: '➕',
    minus: '➖'
  };
  return map[icon] || '•';
}

function handleMenuClick(menu) {
  if (menu.menu_type === 'folder') return;
  if (menu.entity_name) {
    uni.navigateTo({
      url: `/pages/entity-list/entity-list?entityName=${menu.entity_name}`
    });
  }
}
</script>

<style scoped>
.index-page {
  padding-bottom: 20px;
}

.user-header {
  background: linear-gradient(135deg, #2979ff 0%, #1565c0 100%);
  padding: 30px 20px;
  color: #fff;
}

.user-info {
  display: flex;
  flex-direction: column;
}

.user-name {
  font-size: 20px;
  font-weight: bold;
}

.user-role {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 4px;
}

.section-title {
  font-size: 15px;
  font-weight: bold;
  color: #333;
  margin-bottom: 12px;
  padding-left: 8px;
  border-left: 3px solid #2979ff;
}

.action-grid {
  display: flex;
  flex-wrap: wrap;
}

.action-item {
  width: 25%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 0;
}

.action-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}

.action-name {
  font-size: 12px;
  color: #666;
  margin-top: 6px;
}

.menu-group {
  margin-bottom: 8px;
}

.menu-group-title {
  font-size: 13px;
  color: #999;
  padding: 8px 0;
  margin-top: 4px;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f5f5f5;
}

.menu-icon {
  width: 24px;
  text-align: center;
  margin-right: 8px;
  color: #2979ff;
  white-space: nowrap;
  overflow: hidden;
}

.menu-name {
  flex: 1;
  font-size: 14px;
  color: #333;
}

.menu-arrow {
  color: #ccc;
  font-size: 18px;
}
</style>
