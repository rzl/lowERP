const jwt = require('jsonwebtoken');
const config = require('../config');
const { getContext } = require('../core/context');
const response = require('../utils/response');
const logger = require('../utils/logger');

/**
 * JWT认证中间件
 * 验证请求头中的Token，将用户信息挂载到req.user
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json(response.unauthorized('缺少认证信息'));
    }
    
    const token = authHeader.substring(7);
    
    // 验证Token
    const decoded = jwt.verify(token, config.jwt.secret);
    
    // 从租户数据库查询用户（确保用户仍存在且有效）
    // 优先从 req.tenant.db 获取，兼容 AsyncLocalStorage 失效的情况
    const db = req.tenant?.db || getContext()?.db;
    
    if (!db) {
      return res.status(500).json(response.error('数据库连接异常', 500));
    }
    
    const user = await db('sys_user')
      .where('id', decoded.userId)
      .where('status', 'active')
      .first();
    
    if (!user) {
      return res.status(401).json(response.unauthorized('用户不存在或已被禁用'));
    }
    
    // 挂载用户信息
    req.user = {
      id: user.id,
      username: user.username,
      realName: user.real_name,
      roles: decoded.roles || []
    };
    
    // 更新上下文中的用户信息
    const store = getContext();
    if (store) {
      store.user = req.user;
    }
    
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json(response.unauthorized('Token已过期'));
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json(response.unauthorized('Token无效'));
    }
    logger.error('认证失败', { error: err.message });
    return res.status(401).json(response.unauthorized());
  }
}

/**
 * 可选认证中间件
 * 有Token则解析，无Token也放行
 */
async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = jwt.verify(token, config.jwt.secret);
      
      const { db } = getContext();
      if (db) {
        const user = await db('sys_user')
          .where('id', decoded.userId)
          .where('status', 'active')
          .first();
        
        if (user) {
          req.user = {
            id: user.id,
            username: user.username,
            realName: user.real_name,
            roles: decoded.roles || []
          };
        }
      }
    }
    
    next();
  } catch (err) {
    // 可选认证，错误时直接放行
    next();
  }
}

/**
 * 生成Token
 */
function generateToken(user) {
  const payload = {
    userId: user.id,
    username: user.username,
    roles: user.roles || []
  };
  
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn
  });
}

/**
 * 生成刷新Token
 */
function generateRefreshToken(user) {
  const payload = {
    userId: user.id,
    type: 'refresh'
  };
  
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.refreshExpiresIn
  });
}

module.exports = {
  authenticate,
  optionalAuth,
  generateToken,
  generateRefreshToken
};
