import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { STORAGE_KEYS } from '../utils/constants';
import { authApi } from '../api/auth';

export const useUserStore = defineStore('user', () => {
  // State
  const token = ref(uni.getStorageSync(STORAGE_KEYS.TOKEN) || '');
  const refreshToken = ref(uni.getStorageSync(STORAGE_KEYS.REFRESH_TOKEN) || '');
  const userInfo = ref(uni.getStorageSync(STORAGE_KEYS.USER_INFO) || null);
  const permissions = ref([]);

  // Getters
  const isLoggedIn = computed(() => !!token.value);
  const hasPermission = computed(() => (code) => permissions.value.includes(code));

  // Actions
  async function login(credentials) {
    const res = await authApi.login(credentials);
    const data = res.data;
    
    token.value = data.token;
    refreshToken.value = data.refreshToken;
    userInfo.value = data.user;
    permissions.value = data.user.permissions || [];
    
    uni.setStorageSync(STORAGE_KEYS.TOKEN, data.token);
    uni.setStorageSync(STORAGE_KEYS.REFRESH_TOKEN, data.refreshToken);
    uni.setStorageSync(STORAGE_KEYS.USER_INFO, data.user);
    
    return data;
  }

  async function fetchUserInfo() {
    try {
      const res = await authApi.getMe();
      userInfo.value = res.data;
      permissions.value = res.data.permissions || [];
      uni.setStorageSync(STORAGE_KEYS.USER_INFO, res.data);
      return res.data;
    } catch (err) {
      console.error('获取用户信息失败', err);
      return null;
    }
  }

  function logout() {
    authApi.logout().catch(() => {});
    
    token.value = '';
    refreshToken.value = '';
    userInfo.value = null;
    permissions.value = [];
    
    uni.removeStorageSync(STORAGE_KEYS.TOKEN);
    uni.removeStorageSync(STORAGE_KEYS.REFRESH_TOKEN);
    uni.removeStorageSync(STORAGE_KEYS.USER_INFO);
    
    uni.reLaunch({ url: '/pages/login/login' });
  }

  return {
    token,
    refreshToken,
    userInfo,
    permissions,
    isLoggedIn,
    hasPermission,
    login,
    fetchUserInfo,
    logout
  };
});
