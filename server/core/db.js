const Knex = require('knex');
const path = require('path');
const fs = require('fs');
const config = require('../config');

// 租户数据库连接缓存
const tenantConnections = new Map();
let platformDb = null;

/**
 * 确保目录存在
 */
function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * 获取平台数据库连接（单例）
 */
function getPlatformDb() {
  if (platformDb) {
    return platformDb;
  }
  
  ensureDir(path.dirname(config.db.platformDbPath));
  
  platformDb = Knex({
    client: config.db.client,
    connection: {
      filename: config.db.platformDbPath
    },
    useNullAsDefault: config.db.useNullAsDefault,
    pool: { min: 1, max: 5 },
    postProcessResponse: (result, queryContext) => result,
    wrapIdentifier: (value, origImpl, queryContext) => origImpl(value)
  });

  // 启用 WAL 模式以支持读写并发
  platformDb.raw('PRAGMA journal_mode = WAL;').catch(err => {
    console.warn('平台数据库 WAL 模式启用失败:', err.message);
  });

  return platformDb;
}

/**
 * 获取租户数据库连接（按租户编码缓存）
 */
function getTenantDb(tenantCode) {
  if (!tenantCode) {
    throw new Error('tenantCode is required');
  }
  
  // 返回缓存的连接
  if (tenantConnections.has(tenantCode)) {
    return tenantConnections.get(tenantCode);
  }
  
  // 构建租户数据库路径
  const tenantDbPath = path.join(config.db.basePath, 'tenants', tenantCode, 'erp.db');
  ensureDir(path.dirname(tenantDbPath));
  
  // 创建新连接
  const db = Knex({
    client: config.db.client,
    connection: {
      filename: tenantDbPath
    },
    useNullAsDefault: config.db.useNullAsDefault,
    pool: { min: 1, max: 5 }
  });

  // 启用 WAL 模式以支持读写并发
  db.raw('PRAGMA journal_mode = WAL;').catch(err => {
    console.warn(`租户 [${tenantCode}] 数据库 WAL 模式启用失败:`, err.message);
  });

  tenantConnections.set(tenantCode, db);
  return db;
}

/**
 * 关闭所有数据库连接
 */
async function closeAllConnections() {
  const closePromises = [];
  
  // 关闭平台库
  if (platformDb) {
    closePromises.push(platformDb.destroy());
    platformDb = null;
  }
  
  // 关闭所有租户库
  for (const [code, db] of tenantConnections.entries()) {
    closePromises.push(db.destroy());
    tenantConnections.delete(code);
  }
  
  await Promise.all(closePromises);
}

/**
 * 创建新租户数据库
 */
async function createTenantDatabase(tenantCode) {
  const tenantDbPath = path.join(config.db.basePath, 'tenants', tenantCode, 'erp.db');
  ensureDir(path.dirname(tenantDbPath));
  
  // 如果文件已存在，先删除（重新初始化场景）
  if (fs.existsSync(tenantDbPath)) {
    fs.unlinkSync(tenantDbPath);
  }
  
  // 创建临时连接执行迁移
  const tempDb = Knex({
    client: config.db.client,
    connection: { filename: tenantDbPath },
    useNullAsDefault: config.db.useNullAsDefault
  });

  // 启用 WAL 模式
  await tempDb.raw('PRAGMA journal_mode = WAL;').catch(() => {});

  try {
    // 执行租户库迁移
    await tempDb.migrate.latest({
      directory: path.join(__dirname, '..', 'migrations', 'tenant')
    });
    
    // 执行种子数据
    await tempDb.seed.run({
      directory: path.join(__dirname, '..', 'seeds')
    });
  } finally {
    await tempDb.destroy();
  }
  
  // 从新连接池获取
  return getTenantDb(tenantCode);
}

/**
 * 获取租户存储目录
 */
function getTenantStoragePath(tenantCode) {
  const storagePath = path.join(config.db.basePath, 'tenants', tenantCode, 'files');
  ensureDir(storagePath);
  return storagePath;
}

module.exports = {
  getPlatformDb,
  getTenantDb,
  closeAllConnections,
  createTenantDatabase,
  getTenantStoragePath
};
