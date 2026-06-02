/**
 * 平台适配工具
 * 处理uni-app在不同平台（微信小程序、H5、App）的差异
 */

/**
 * 判断当前平台
 */
export function getPlatform() {
  // #ifdef MP-WEIXIN
  return 'mp-weixin';
  // #endif
  // #ifdef H5
  return 'h5';
  // #endif
  // #ifdef APP-PLUS
  return 'app';
  // #endif
  return 'unknown';
}

export const isWeixin = () => getPlatform() === 'mp-weixin';
export const isH5 = () => getPlatform() === 'h5';
export const isApp = () => getPlatform() === 'app';

/**
 * 微信登录
 * 小程序：调用 wx.login 获取 code
 * H5：使用账号密码登录
 */
export async function platformLogin(credentials = {}) {
  // #ifdef MP-WEIXIN
  return new Promise((resolve, reject) => {
    uni.login({
      provider: 'weixin',
      success: (res) => {
        if (res.code) {
          // 将 code 发送到后端换取 token
          resolve({
            type: 'weixin',
            code: res.code,
            tenantCode: credentials.tenantCode || 'default'
          });
        } else {
          reject(new Error('微信登录失败'));
        }
      },
      fail: reject
    });
  });
  // #endif

  // #ifndef MP-WEIXIN
  // H5/App 直接返回账号密码
  return {
    type: 'password',
    username: credentials.username,
    password: credentials.password,
    tenantCode: credentials.tenantCode || 'default'
  };
  // #endif
}

/**
 * 扫码
 * 小程序：调用 uni.scanCode
 * H5：提示不支持
 */
export async function platformScan() {
  // #ifdef MP-WEIXIN
  return new Promise((resolve, reject) => {
    uni.scanCode({
      scanType: ['barCode', 'qrCode'],
      success: (res) => resolve(res.result),
      fail: reject
    });
  });
  // #endif

  // #ifndef MP-WEIXIN
  return Promise.reject(new Error('当前平台不支持扫码'));
  // #endif
}

/**
 * 选择图片
 * 小程序：uni.chooseMedia
 * H5：uni.chooseImage
 */
export async function platformChooseImage(options = {}) {
  // #ifdef MP-WEIXIN
  return new Promise((resolve, reject) => {
    uni.chooseMedia({
      count: options.count || 1,
      mediaType: ['image'],
      sourceType: options.sourceType || ['album', 'camera'],
      success: (res) => {
        resolve(res.tempFiles.map(f => f.tempFilePath));
      },
      fail: reject
    });
  });
  // #endif

  // #ifndef MP-WEIXIN
  return new Promise((resolve, reject) => {
    uni.chooseImage({
      count: options.count || 1,
      sourceType: options.sourceType || ['album', 'camera'],
      success: (res) => resolve(res.tempFilePaths),
      fail: reject
    });
  });
  // #endif
}

/**
 * 分享
 * 小程序：onShareAppMessage
 * H5：navigator.share 或复制链接
 */
export function platformShare(options = {}) {
  // #ifdef MP-WEIXIN
  return {
    title: options.title || 'lowERP 低代码管理系统',
    path: options.path || '/pages/index/index',
    imageUrl: options.imageUrl || ''
  };
  // #endif

  // #ifdef H5
  if (navigator.share) {
    navigator.share({
      title: options.title || 'lowERP',
      text: options.desc || '',
      url: window.location.href
    });
  } else {
    uni.showToast({ title: '请复制链接分享', icon: 'none' });
  }
  // #endif
}

/**
 * 获取系统信息
 */
export function getSystemInfo() {
  return new Promise((resolve) => {
    uni.getSystemInfo({
      success: resolve
    });
  });
}

/**
 * 获取网络状态
 */
export function getNetworkType() {
  return new Promise((resolve) => {
    uni.getNetworkType({
      success: (res) => resolve(res.networkType)
    });
  });
}
