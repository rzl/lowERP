const response = require('../utils/response');
const logger = require('../utils/logger');

/**
 * 全局错误处理中间件
 * 捕获所有未处理的错误，统一格式化响应
 */
function errorHandler(err, req, res, next) {
  // 记录错误日志
  logger.error('请求处理错误', {
    error: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    tenantCode: req.tenant?.code
  });
  
  // 处理特定类型的错误
  
  // Joi 校验错误
  if (err.isJoi) {
    const errors = err.details.map(d => ({
      field: d.path.join('.'),
      message: d.message
    }));
    return res.status(422).json(response.validationError(errors));
  }
  
  // Knex/SQLite 唯一性冲突
  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json(response.error('数据已存在，违反唯一性约束', 409));
  }
  
  // Knex/SQLite 外键约束
  if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return res.status(409).json(response.error('数据关联冲突，外键约束失败', 409));
  }
  
  // 业务逻辑错误（自定义错误可带statusCode）
  if (err.statusCode) {
    return res.status(err.statusCode).json(response.error(err.message, err.statusCode));
  }
  
  // 开发环境返回详细错误
  if (process.env.NODE_ENV === 'development') {
    return res.status(500).json({
      code: 500,
      message: err.message,
      data: {
        stack: err.stack,
        type: err.name
      }
    });
  }
  
  // 生产环境隐藏细节
  return res.status(500).json(response.error('服务器内部错误', 500));
}

/**
 * 404 处理
 */
function notFoundHandler(req, res) {
  res.status(404).json(response.notFound('接口不存在'));
}

module.exports = {
  errorHandler,
  notFoundHandler
};
