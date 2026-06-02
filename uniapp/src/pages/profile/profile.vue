<template>
  <view class="profile-page">
    <!-- 用户信息卡片 -->
    <view class="user-card">
      <view class="user-avatar">
        <text class="avatar-text">{{ avatarText }}</text>
      </view>
      <view class="user-info">
        <text class="user-name">{{ userInfo?.realName || userInfo?.username || '未登录' }}</text>
        <text class="user-role">{{ userInfo?.roles?.join(', ') || '' }}</text>
      </view>
    </view>
    
    <!-- 功能列表 -->
    <view class="menu-list card">
      <view class="menu-item" @click="handleRefreshMetadata">
        <text class="menu-icon">🔄</text>
        <text class="menu-name">刷新配置</text>
        <text class="menu-arrow">›</text>
      </view>
      <view class="menu-item" @click="handleChangePassword">
        <text class="menu-icon">🔒</text>
        <text class="menu-name">修改密码</text>
        <text class="menu-arrow">›</text>
      </view>
      <view class="menu-item" @click="handleAbout">
        <text class="menu-icon">ℹ️</text>
        <text class="menu-name">关于系统</text>
        <text class="menu-arrow">›</text>
      </view>
    </view>
    
    <!-- 退出登录 -->
    <view class="logout-section">
      <button class="logout-btn" @click="handleLogout">退出登录</button>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue';
import { useUserStore } from '../../store/user';
import { useMetadataStore } from '../../store/metadata';

const userStore = useUserStore();
const metadataStore = useMetadataStore();

const userInfo = computed(() => userStore.userInfo);

const avatarText = computed(() => {
  const name = userInfo.value?.realName || userInfo.value?.username || '?';
  return name.charAt(0).toUpperCase();
});

async function handleRefreshMetadata() {
  uni.showLoading({ title: '刷新中...' });
  metadataStore.clearCache();
  await metadataStore.loadAll();
  uni.hideLoading();
  uni.showToast({ title: '刷新成功', icon: 'success' });
}

function handleChangePassword() {
  uni.showToast({ title: '功能开发中', icon: 'none' });
}

function handleAbout() {
  uni.showModal({
    title: '关于 lowERP',
    content: '低代码ERP管理系统\n版本: 1.0.0\n技术栈: Node.js + SQLite + uni-app',
    showCancel: false
  });
}

function handleLogout() {
  uni.showModal({
    title: '确认退出',
    content: '确定要退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        userStore.logout();
      }
    }
  });
}
</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 20px;
}

.user-card {
  background: linear-gradient(135deg, #2979ff 0%, #1565c0 100%);
  padding: 30px 20px;
  display: flex;
  align-items: center;
}

.user-avatar {
  width: 60px;
  height: 60px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-text {
  font-size: 24px;
  color: #fff;
  font-weight: bold;
}

.user-info {
  margin-left: 16px;
  display: flex;
  flex-direction: column;
}

.user-name {
  font-size: 18px;
  font-weight: bold;
  color: #fff;
}

.user-role {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 4px;
}

.menu-list {
  margin: 12px 8px;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 14px 0;
  border-bottom: 1px solid #f5f5f5;
}

.menu-item:last-child {
  border-bottom: none;
}

.menu-icon {
  width: 28px;
  text-align: center;
  margin-right: 8px;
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

.logout-section {
  margin: 24px 16px;
}

.logout-btn {
  width: 100%;
  height: 44px;
  line-height: 44px;
  background: #ffe6e6;
  color: #e43d33;
  border-radius: 6px;
  font-size: 15px;
  border: 1px solid #ffcdd2;
}
</style>
