<template>
  <view class="login-page">
    <view class="login-header">
      <text class="app-title">lowERP</text>
      <text class="app-subtitle">低代码ERP管理系统</text>
    </view>
    
    <view class="login-form card">
      <view class="form-item">
        <text class="form-label">租户编码</text>
        <input 
          v-model="form.tenantCode"
          class="form-input"
          placeholder="请输入租户编码"
        />
      </view>
      
      <view class="form-item">
        <text class="form-label">用户名</text>
        <input 
          v-model="form.username"
          class="form-input"
          placeholder="请输入用户名"
        />
      </view>
      
      <view class="form-item">
        <text class="form-label">密码</text>
        <input 
          v-model="form.password"
          class="form-input"
          type="password"
          placeholder="请输入密码"
          @confirm="handleLogin"
        />
      </view>
      
      <button class="login-btn" :loading="loading" @click="handleLogin">登录</button>
    </view>
    
    <view class="login-tips">
      <text class="tips-text">默认账号: admin / admin123</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { useUserStore } from '../../store/user';
import { useMetadataStore } from '../../store/metadata';
import { STORAGE_KEYS } from '../../utils/constants';

const userStore = useUserStore();
const metadataStore = useMetadataStore();

const form = ref({
  tenantCode: 'default',
  username: 'admin',
  password: 'admin123'
});

const loading = ref(false);

async function handleLogin() {
  if (!form.value.tenantCode || !form.value.username || !form.value.password) {
    uni.showToast({ title: '请填写完整信息', icon: 'none' });
    return;
  }
  
  loading.value = true;
  
  try {
    // 保存租户编码
    uni.setStorageSync(STORAGE_KEYS.TENANT_CODE, form.value.tenantCode);
    
    await userStore.login({
      username: form.value.username,
      password: form.value.password
    });
    
    // 加载元数据
    await metadataStore.loadAll();
    
    uni.showToast({ title: '登录成功', icon: 'success' });
    
    setTimeout(() => {
      uni.switchTab({ url: '/pages/index/index' });
    }, 500);
  } catch (err) {
    console.error('登录失败', err);
    uni.showToast({ title: err.message || '登录失败', icon: 'none' });
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #2979ff 0%, #1565c0 100%);
  padding: 40px 20px;
}

.login-header {
  text-align: center;
  padding: 40px 0;
}

.app-title {
  display: block;
  font-size: 36px;
  font-weight: bold;
  color: #fff;
  letter-spacing: 2px;
}

.app-subtitle {
  display: block;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 8px;
}

.login-form {
  background: #fff;
  border-radius: 12px;
  padding: 24px 20px;
}

.form-item {
  margin-bottom: 16px;
}

.form-label {
  display: block;
  font-size: 13px;
  color: #666;
  margin-bottom: 6px;
}

.form-input {
  width: 100%;
  height: 44px;
  padding: 0 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
  background: #f9f9f9;
  box-sizing: border-box;
}

.login-btn {
  width: 100%;
  height: 44px;
  line-height: 44px;
  background: #2979ff;
  color: #fff;
  border-radius: 6px;
  font-size: 16px;
  border: none;
  margin-top: 8px;
}

.login-tips {
  text-align: center;
  margin-top: 20px;
}

.tips-text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}
</style>
