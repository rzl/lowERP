const { getPlatformDb } = require('../core/db');
const { runInContext } = require('../core/context');
const response = require('../utils/response');
const logger = require('../utils/logger');

/**
 * 租户识别中间件
 * 从请求头或域名中解析租户编码，建立数据库连接
 */
async function tenantResolver(req, res, next) {
  try {
    // 1. 从Header获取租户编码
    let tenantCode = req.headers['x-tenant-code'] || req.headers['x-tenant-id'];
    
    // 2. 从子域名解析（如：demo001.erp.com）
    if (!tenantCode && req.headers.host) {
      const hostParts = req.headers.host.split('.');
      if (hostParts.length > 2) {
        tenantCode = hostParts[0];
      }
    }
    
    // 3. 开发环境默认值
    if (!tenantCode && process.env.NODE_ENV === 'development') {
      tenantCode = 'default';
    }
    
    if (!tenantCode) {
      return res.status(400).json(response.error('缺少租户标识，请提供 X-Tenant-Code', 400));
    }
    
    // 4. 验证租户是否存在且有效（平台库查询）
    const platformDb = getPlatformDb();
    const tenant = await platformDb('sys_tenant')
      .where('tenant_code', tenantCode)
      .where('status', 'active')
      .first();
    
    if (!tenant) {
      return res.status(403).json(response.error('租户不存在或已被停用', 403));
    }
    
    // 5. 检查租户是否过期
    if (tenant.expire_date && new Date(tenant.expire_date) < new Date()) {
      return res.status(403).json(response.error('租户服务已过期', 403));
    }
    
    // 6. 获取租户数据库连接
    const { getTenantDb } = require('../core/db');
    const tenantDb = getTenantDb(tenantCode);
    
    // 7. 将租户信息挂载到请求对象
    req.tenant = {
      id: tenant.id,
      code: tenantCode,
      name: tenant.tenant_name,
      db: tenantDb
    };
    
    // 8. 在 CLS 上下文中运行后续处理
    runInContext({
      tenantId: tenant.id,
      tenantCode,
      db: tenantDb,
      user: null
    }, () => {
      next();
    });
    
  } catch (err) {
    logger.error('租户解析失败', { error: err.message });
    return res.status(500).json(response.error('租户解析失败', 500));
  }
}

module.exports = tenantResolver;
