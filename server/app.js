const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const config = require('./config');
const { getPlatformDb, getTenantDb, closeAllConnections } = require('./core/db');
const { runInContext } = require('./core/context');
const tenantResolver = require('./middleware/tenant-resolver');
const { errorHandler, notFoundHandler } = require('./middleware/error-handler');
const logger = require('./utils/logger');
const routes = require('./routes');

const app = express();

// 确保日志目录存在
if (!fs.existsSync('logs')) {
  fs.mkdirSync('logs', { recursive: true });
}

// 确保数据目录存在
if (!fs.existsSync(config.db.basePath)) {
  fs.mkdirSync(config.db.basePath, { recursive: true });
}

// 中间件
app.use(cors({
  origin: true,
  credentials: true,
  exposedHeaders: ['X-Tenant-Code']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 请求日志
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`, {
      tenantCode: req.tenant?.code,
      userId: req.user?.id
    });
  });
  next();
});

// 平台数据库初始化（首次启动时）
async function initPlatformDatabase() {
  try {
    const platformDb = getPlatformDb();
    
    // 检查是否已初始化
    const hasMigrations = await platformDb.schema.hasTable('knex_migrations');
    if (!hasMigrations) {
      logger.info('平台数据库未初始化，开始执行迁移...');
      await platformDb.migrate.latest({
        directory: path.join(__dirname, 'migrations', 'platform')
      });
      logger.info('平台数据库迁移完成');
    }
    
    // 检查默认租户数据库是否存在
    const defaultTenant = await platformDb('sys_tenant')
      .where('tenant_code', 'default')
      .first();
    
    if (!defaultTenant) {
      logger.info('创建默认租户...');
      const dbPath = path.join(config.db.basePath, 'tenants', 'default', 'erp.db');
      const storagePath = path.join(config.db.basePath, 'tenants', 'default', 'files');
      
      await platformDb('sys_tenant').insert({
        tenant_code: 'default',
        tenant_name: '默认租户',
        status: 'active',
        package_type: 'enterprise',
        db_path: dbPath,
        storage_path: storagePath
      });
      
      // 创建默认租户数据库
      const { createTenantDatabase } = require('./core/db');
      await createTenantDatabase('default');
      logger.info('默认租户创建完成');
    }
    
  } catch (err) {
    logger.error('平台数据库初始化失败', { error: err.message });
    throw err;
  }
}

// 租户解析中间件（排除不需要租户的路由）
app.use(async (req, res, next) => {
  // 健康检查完全跳过
  if (req.path.startsWith('/api/health')) {
    return next();
  }

  // 平台管理接口不需要验证租户，但仍需默认租户DB供认证使用
  if (req.path.startsWith('/api/admin/tenant')) {
    const { getTenantDb } = require('./core/db');
    const { runInContext } = require('./core/context');
    const tenantCode = req.headers['x-tenant-code'] || 'default';
    try {
      const tenantDb = getTenantDb(tenantCode);
      req.tenant = { code: tenantCode, db: tenantDb };
      runInContext({ tenantCode, db: tenantDb, user: null }, () => next());
    } catch (err) {
      logger.error('平台管理接口租户DB初始化失败', { error: err.message });
      return next();
    }
    return;
  }

  // 其他接口需要完整租户解析
  tenantResolver(req, res, next);
});

// API路由
app.use('/api', routes);

// 静态文件服务（文件下载）
app.use('/files', express.static(path.join(config.db.basePath, 'tenants')));

// 404处理
app.use(notFoundHandler);

// 全局错误处理
app.use(errorHandler);

// 启动服务器
async function startServer() {
  try {
    await initPlatformDatabase();
    
    app.listen(config.port, () => {
      logger.info(`========================================`);
      logger.info(`🚀 lowERP 服务已启动`);
      logger.info(`📡 端口: ${config.port}`);
      logger.info(`🌍 环境: ${config.env}`);
      logger.info(`💾 数据库: ${config.db.client}`);
      logger.info(`========================================`);
    });
  } catch (err) {
    logger.error('服务器启动失败', { error: err.message });
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGTERM', async () => {
  logger.info('收到SIGTERM信号，开始优雅关闭...');
  await closeAllConnections();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('收到SIGINT信号，开始优雅关闭...');
  await closeAllConnections();
  process.exit(0);
});

// 启动
startServer();

module.exports = app;
