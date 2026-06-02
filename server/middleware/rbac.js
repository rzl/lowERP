const { getCurrentDb, getCurrentUser } = require('../core/context');
const response = require('../utils/response');
const logger = require('../utils/logger');

/**
 * RBAC权限校验中间件
 * @param {string} requiredPermission - 需要的权限码，如 'purchase_order:create'
 * @returns {Function} Express中间件
 */
function requirePermission(requiredPermission) {
  return async (req, res, next) => {
    try {
      const user = req.user || getCurrentUser();
      
      if (!user) {
        return res.status(401).json(response.unauthorized('请先登录'));
      }
      
      // 超级管理员直接放行
      if (user.roles && user.roles.includes('super_admin')) {
        return next();
      }
      
      const db = getCurrentDb();
      if (!db) {
        return res.status(500).json(response.error('数据库连接异常', 500));
      }
      
      // 查询用户角色拥有的权限
      const permissions = await db('sys_permission')
        .join('sys_role_permission', 'sys_permission.id', 'sys_role_permission.permission_id')
        .join('sys_user_role', 'sys_role_permission.role_id', 'sys_user_role.role_id')
        .where('sys_user_role.user_id', user.id)
        .where('sys_permission.perm_code', requiredPermission)
        .select('sys_permission.perm_code')
        .first();
      
      if (!permissions) {
        logger.warn('权限不足', {
          userId: user.id,
          username: user.username,
          required: requiredPermission,
          url: req.originalUrl
        });
        return res.status(403).json(response.forbidden(`无权执行此操作，需要权限: ${requiredPermission}`));
      }
      
      next();
    } catch (err) {
      logger.error('权限校验失败', { error: err.message });
      return res.status(500).json(response.error('权限校验失败', 500));
    }
  };
}

/**
 * 校验用户是否有指定权限（不中断请求，用于条件渲染）
 * @param {string} permissionCode 
 * @returns {boolean}
 */
async function hasPermission(userId, permissionCode) {
  try {
    const db = getCurrentDb();
    if (!db) return false;
    
    const perm = await db('sys_permission')
      .join('sys_role_permission', 'sys_permission.id', 'sys_role_permission.permission_id')
      .join('sys_user_role', 'sys_role_permission.role_id', 'sys_user_role.role_id')
      .where('sys_user_role.user_id', userId)
      .where('sys_permission.perm_code', permissionCode)
      .first();
    
    return !!perm;
  } catch (err) {
    return false;
  }
}

/**
 * 获取用户所有权限
 */
async function getUserPermissions(userId) {
  try {
    const db = getCurrentDb();
    if (!db) return [];
    
    const perms = await db('sys_permission')
      .join('sys_role_permission', 'sys_permission.id', 'sys_role_permission.permission_id')
      .join('sys_user_role', 'sys_role_permission.role_id', 'sys_user_role.role_id')
      .where('sys_user_role.user_id', userId)
      .select('sys_permission.perm_code');
    
    return perms.map(p => p.perm_code);
  } catch (err) {
    return [];
  }
}

module.exports = {
  requirePermission,
  hasPermission,
  getUserPermissions
};
