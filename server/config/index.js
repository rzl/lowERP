require('dotenv').config();
const path = require('path');

const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,
  
  jwt: {
    secret: process.env.JWT_SECRET || 'default_secret_change_me',
    expiresIn: parseInt(process.env.JWT_EXPIRES_IN, 10) || 7200,
    refreshExpiresIn: parseInt(process.env.JWT_REFRESH_EXPIRES_IN, 10) || 604800
  },
  
  db: {
    basePath: process.env.DB_BASE_PATH || './data',
    platformDbPath: process.env.PLATFORM_DB_PATH || './data/platform/platform.db',
    client: 'sqlite3',
    useNullAsDefault: true,
    pool: {
      min: 1,
      max: 5
    }
  },
  
  upload: {
    maxFileSize: 50 * 1024 * 1024, // 50MB
    allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'application/msword']
  },
  
  log: {
    level: process.env.LOG_LEVEL || 'info'
  },
  
  // 脚本引擎安全配置
  script: {
    timeout: 5000, // 5秒
    maxMemory: 64 * 1024 * 1024 // 64MB
  }
};

module.exports = config;
