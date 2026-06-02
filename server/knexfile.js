const path = require('path');
const config = require('./config');

module.exports = {
  // 平台数据库配置
  platform: {
    client: config.db.client,
    connection: {
      filename: config.db.platformDbPath
    },
    useNullAsDefault: config.db.useNullAsDefault,
    pool: config.db.pool,
    migrations: {
      directory: path.join(__dirname, 'migrations', 'platform'),
      tableName: 'knex_migrations'
    },
    seeds: {
      directory: path.join(__dirname, 'seeds')
    }
  },
  
  // 租户数据库配置模板（运行时动态指定filename）
  tenant: {
    client: config.db.client,
    connection: {
      filename: ':memory:' // 占位符，运行时替换
    },
    useNullAsDefault: config.db.useNullAsDefault,
    pool: config.db.pool,
    migrations: {
      directory: path.join(__dirname, 'migrations', 'tenant'),
      tableName: 'knex_migrations'
    }
  }
};
