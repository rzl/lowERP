const winston = require('winston');
const path = require('path');
const config = require('../config');

const { combine, timestamp, printf, colorize, json } = winston.format;

// 自定义日志格式
const customFormat = printf(({ level, message, timestamp, ...metadata }) => {
  let msg = `${timestamp} [${level}]: ${message}`;
  if (Object.keys(metadata).length > 0) {
    msg += ` ${JSON.stringify(metadata)}`;
  }
  return msg;
});

const logger = winston.createLogger({
  level: config.log.level,
  defaultMeta: { service: 'lowERP' },
  transports: [
    // 控制台输出（开发环境带颜色）
    new winston.transports.Console({
      format: combine(
        colorize(),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        customFormat
      )
    }),
    // 文件输出 - 所有日志
    new winston.transports.File({
      filename: path.join('logs', 'combined.log'),
      format: combine(timestamp(), json())
    }),
    // 文件输出 - 错误日志
    new winston.transports.File({
      filename: path.join('logs', 'error.log'),
      level: 'error',
      format: combine(timestamp(), json())
    })
  ]
});

module.exports = logger;
