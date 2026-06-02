const { createNamespace } = require('cls-hooked');

// 创建命名空间
const lowERPNS = createNamespace('lowERP');

/**
 * 获取当前请求的上下文
 * @returns {Object} { tenantId, tenantCode, db, user }
 */
function getContext() {
  return {
    tenantId: lowERPNS.get('tenantId'),
    tenantCode: lowERPNS.get('tenantCode'),
    db: lowERPNS.get('db'),
    user: lowERPNS.get('user')
  };
}

/**
 * 获取当前租户数据库实例
 */
function getCurrentDb() {
  return lowERPNS.get('db');
}

/**
 * 获取当前租户编码
 */
function getCurrentTenantCode() {
  return lowERPNS.get('tenantCode');
}

/**
 * 获取当前登录用户
 */
function getCurrentUser() {
  return lowERPNS.get('user');
}

/**
 * 在当前上下文中执行回调函数
 * @param {Object} context - 上下文对象
 * @param {Function} callback - 要执行的函数
 */
function runInContext(context, callback) {
  return lowERPNS.run(() => {
    Object.entries(context).forEach(([key, value]) => {
      lowERPNS.set(key, value);
    });
    return callback();
  });
}

/**
 * 设置上下文中的单个值
 */
function setContextValue(key, value) {
  lowERPNS.set(key, value);
}

module.exports = {
  lowERPNS,
  getContext,
  getCurrentDb,
  getCurrentTenantCode,
  getCurrentUser,
  runInContext,
  setContextValue
};
