import { API_BASE_URL, STORAGE_KEYS } from '../utils/constants';

/**
 * 统一请求封装
 */
export function request(options) {
  return new Promise((resolve, reject) => {
    const token = uni.getStorageSync(STORAGE_KEYS.TOKEN);
    const tenantCode = uni.getStorageSync(STORAGE_KEYS.TENANT_CODE) || 'default';
    
    uni.request({
      url: `${API_BASE_URL}${options.url}`,
      method: options.method || 'GET',
      data: options.data,
      header: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : '',
        'X-Tenant-Code': tenantCode,
        ...(options.header || {})
      },
      success: (res) => {
        if (res.statusCode === 401) {
          uni.removeStorageSync(STORAGE_KEYS.TOKEN);
          uni.removeStorageSync(STORAGE_KEYS.USER_INFO);
          uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' });
          setTimeout(() => {
            uni.reLaunch({ url: '/pages/login/login' });
          }, 1500);
          reject(new Error('Unauthorized'));
          return;
        }
        
        if (res.statusCode >= 500) {
          uni.showToast({ title: '服务器错误', icon: 'none' });
          reject(res.data);
          return;
        }
        
        if (res.data.code !== 200) {
          uni.showToast({ title: res.data.message || '请求失败', icon: 'none' });
          reject(res.data);
          return;
        }
        
        resolve(res.data);
      },
      fail: (err) => {
        uni.showToast({ title: '网络请求失败', icon: 'none' });
        reject(err);
      }
    });
  });
}

export const api = {
  get: (url, params, header) => request({ url, method: 'GET', data: params, header }),
  post: (url, data, header) => request({ url, method: 'POST', data, header }),
  put: (url, data, header) => request({ url, method: 'PUT', data, header }),
  patch: (url, data, header) => request({ url, method: 'PATCH', data, header }),
  delete: (url, params, header) => request({ url, method: 'DELETE', data: params, header })
};
