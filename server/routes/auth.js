const express = require('express');
const bcrypt = require('bcryptjs');
const Joi = require('joi');
const { getCurrentDb, getContext } = require('../core/context');
const { authenticate, generateToken, generateRefreshToken } = require('../middleware/auth');
const response = require('../utils/response');
const logger = require('../utils/logger');

const router = express.Router();

// 登录校验Schema
const loginSchema = Joi.object({
  username: Joi.string().required().min(2).max(50),
  password: Joi.string().required().min(4).max(50)
});

// 修改密码校验Schema
const changePasswordSchema = Joi.object({
  oldPassword: Joi.string().required(),
  newPassword: Joi.string().required().min(6).max(50)
});

/**
 * POST /api/auth/login
 * 用户登录
 */
router.post('/login', async (req, res, next) => {
  try {
    const { error, value } = loginSchema.validate(req.body, { allowUnknown: true });
    if (error) {
      return res.status(422).json(response.validationError(
        error.details.map(d => ({ field: d.path.join('.'), message: d.message }))
      ));
    }
    
    const { username, password } = value;
    
    // 从header或请求体获取租户编码
    const tenantCode = req.headers['x-tenant-code'] || req.headers['x-tenant-id'] || req.body.tenantCode;
    if (!tenantCode) {
      return res.status(400).json(response.error('缺少租户标识，请提供 X-Tenant-Code', 400));
    }
    
    // 获取租户数据库连接
    const { getTenantDb } = require('../core/db');
    const db = getTenantDb(tenantCode);
    
    // 查询用户
    const user = await db('sys_user')
      .where('username', username)
      .first();
    
    if (!user) {
      return res.status(401).json(response.unauthorized('用户名或密码错误'));
    }
    
    if (user.status !== 'active') {
      return res.status(401).json(response.unauthorized('账号已被禁用'));
    }
    
    // 校验密码
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json(response.unauthorized('用户名或密码错误'));
    }
    
    // 查询用户角色
    const roles = await db('sys_role')
      .join('sys_user_role', 'sys_role.id', 'sys_user_role.role_id')
      .where('sys_user_role.user_id', user.id)
      .select('sys_role.role_code');
    
    // 生成Token
    const tokenPayload = {
      id: user.id,
      username: user.username,
      realName: user.real_name,
      roles: roles.map(r => r.role_code)
    };
    
    const token = generateToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);
    
    // 更新最后登录时间
    await db('sys_user').where('id', user.id).update({ last_login_at: new Date() });
    
    logger.info('用户登录成功', { username, userId: user.id });
    
    res.json(response.success({
      token,
      refreshToken,
      expiresIn: 7200,
      user: {
        id: user.id,
        username: user.username,
        realName: user.real_name,
        avatar: user.avatar,
        roles: tokenPayload.roles
      }
    }, '登录成功'));
    
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/refresh
 * 刷新Token
 */
router.post('/refresh', async (req, res, next) => {
  try {
    const jwt = require('jsonwebtoken');
    const config = require('../config');
    
    const refreshToken = req.headers.authorization?.substring(7);
    if (!refreshToken) {
      return res.status(401).json(response.unauthorized('缺少刷新Token'));
    }
    
    const decoded = jwt.verify(refreshToken, config.jwt.secret);
    
    if (decoded.type !== 'refresh') {
      return res.status(401).json(response.unauthorized('无效的刷新Token'));
    }
    
    const db = getCurrentDb();
    const user = await db('sys_user').where('id', decoded.userId).first();
    
    if (!user || user.status !== 'active') {
      return res.status(401).json(response.unauthorized('用户不存在或已被禁用'));
    }
    
    const roles = await db('sys_role')
      .join('sys_user_role', 'sys_role.id', 'sys_user_role.role_id')
      .where('sys_user_role.user_id', user.id)
      .select('sys_role.role_code');
    
    const tokenPayload = {
      id: user.id,
      username: user.username,
      realName: user.real_name,
      roles: roles.map(r => r.role_code)
    };
    
    const newToken = generateToken(tokenPayload);
    
    res.json(response.success({
      token: newToken,
      expiresIn: config.jwt.expiresIn
    }, '刷新成功'));
    
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/me
 * 获取当前用户信息
 */
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const user = req.user;
    
    if (!user) {
      return res.status(401).json(response.unauthorized());
    }
    
    const userInfo = await db('sys_user')
      .where('id', user.id)
      .first();
    
    if (!userInfo) {
      return res.status(401).json(response.unauthorized('用户不存在'));
    }
    
    // 查询权限列表
    const { getUserPermissions } = require('../middleware/rbac');
    const permissions = await getUserPermissions(user.id);
    
    res.json(response.success({
      id: userInfo.id,
      username: userInfo.username,
      realName: userInfo.real_name,
      employeeNo: userInfo.employee_no,
      phone: userInfo.phone,
      email: userInfo.email,
      avatar: userInfo.avatar,
      departmentId: userInfo.department_id,
      status: userInfo.status,
      roles: user.roles || [],
      permissions
    }));
    
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/change-password
 * 修改密码
 */
router.post('/change-password', async (req, res, next) => {
  try {
    const { error, value } = changePasswordSchema.validate(req.body);
    if (error) {
      return res.status(422).json(response.validationError(
        error.details.map(d => ({ field: d.path.join('.'), message: d.message }))
      ));
    }
    
    const db = getCurrentDb();
    const user = req.user;
    
    if (!user) {
      return res.status(401).json(response.unauthorized());
    }
    
    const userInfo = await db('sys_user').where('id', user.id).first();
    
    // 校验旧密码
    const isValid = await bcrypt.compare(value.oldPassword, userInfo.password_hash);
    if (!isValid) {
      return res.status(422).json(response.error('旧密码不正确', 422));
    }
    
    // 更新密码
    const newHash = await bcrypt.hash(value.newPassword, 10);
    await db('sys_user').where('id', user.id).update({ password_hash: newHash });
    
    logger.info('用户修改密码', { userId: user.id });
    
    res.json(response.success(null, '密码修改成功'));
    
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/weixin-login
 * 微信小程序登录
 * 通过 wx.login 获取的 code 换取用户身份
 */
router.post('/weixin-login', async (req, res, next) => {
  try {
    const { code, tenantCode: bodyTenantCode } = req.body;
    
    if (!code) {
      return res.status(400).json(response.error('缺少微信登录 code', 400));
    }
    
    // 从header或请求体获取租户编码
    const tenantCode = req.headers['x-tenant-code'] || req.headers['x-tenant-id'] || bodyTenantCode;
    if (!tenantCode) {
      return res.status(400).json(response.error('缺少租户标识，请提供 X-Tenant-Code', 400));
    }
    
    // 获取租户数据库连接
    const { getTenantDb } = require('../core/db');
    const db = getTenantDb(tenantCode);
    
    // 模拟微信小程序 code2session（生产环境应调用微信接口）
    // https://api.weixin.qq.com/sns/jscode2session?appid=xxx&secret=xxx&js_code=xxx&grant_type=authorization_code
    let openid, unionid;
    
    // 模拟环境：code 以 mock_ 开头或没有配置微信小程序
    const wxAppId = process.env.WX_APPID;
    if (!wxAppId || code.startsWith('mock_')) {
      // 模拟 openid
      openid = `mock_openid_${code}`;
      unionid = null;
    } else {
      // TODO: 生产环境调用微信接口
      // const wxRes = await fetch(`https://api.weixin.qq.com/sns/jscode2session?appid=${wxAppId}&secret=${process.env.WX_SECRET}&js_code=${code}&grant_type=authorization_code`);
      // const wxData = await wxRes.json();
      // openid = wxData.openid;
      // unionid = wxData.unionid;
      openid = `openid_${code}`;
    }
    
    // 查找是否已绑定微信用户
    let user = await db('sys_user')
      .where('wx_openid', openid)
      .first();
    
    // 如果未找到，尝试用默认账号登录（首次绑定时）
    if (!user) {
      // 查找默认管理员账号并绑定微信
      user = await db('sys_user')
        .where('username', 'admin')
        .first();
      
      if (user) {
        // 绑定微信 openid
        await db('sys_user')
          .where('id', user.id)
          .update({ wx_openid: openid, wx_unionid: unionid });
        user.wx_openid = openid;
      }
    }
    
    if (!user) {
      return res.status(401).json(response.error('微信账号未绑定系统用户，请先使用账号密码登录', 401));
    }
    
    if (user.status !== 'active') {
      return res.status(401).json(response.unauthorized('账号已被禁用'));
    }
    
    // 查询用户角色
    const roles = await db('sys_role')
      .join('sys_user_role', 'sys_role.id', 'sys_user_role.role_id')
      .where('sys_user_role.user_id', user.id)
      .select('sys_role.role_code');
    
    // 生成Token
    const tokenPayload = {
      id: user.id,
      username: user.username,
      realName: user.real_name,
      roles: roles.map(r => r.role_code)
    };
    
    const token = generateToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);
    
    // 更新最后登录时间
    await db('sys_user').where('id', user.id).update({ last_login_at: new Date() });
    
    logger.info('微信登录成功', { username: user.username, userId: user.id, openid });
    
    res.json(response.success({
      accessToken: token,
      refreshToken,
      expiresIn: 7200,
      user: {
        id: user.id,
        username: user.username,
        realName: user.real_name,
        avatar: user.avatar,
        roles: tokenPayload.roles
      }
    }, '微信登录成功'));
    
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/bind-weixin
 * 绑定微信账号（已登录用户）
 */
router.post('/bind-weixin', authenticate, async (req, res, next) => {
  try {
    const { code } = req.body;
    const db = getCurrentDb();
    const user = req.user;
    
    if (!code) {
      return res.status(400).json(response.error('缺少微信登录 code', 400));
    }
    
    // 模拟 openid
    const openid = `mock_openid_${code}`;
    
    // 检查是否已被其他用户绑定
    const existing = await db('sys_user')
      .where('wx_openid', openid)
      .whereNot('id', user.id)
      .first();
    
    if (existing) {
      return res.status(422).json(response.error('该微信账号已被其他用户绑定', 422));
    }
    
    // 绑定
    await db('sys_user')
      .where('id', user.id)
      .update({ wx_openid: openid });
    
    res.json(response.success(null, '微信绑定成功'));
    
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/logout
 * 退出登录
 */
router.post('/logout', async (req, res) => {
  // JWT无状态，客户端删除Token即可
  // 后续如需Token黑名单可在此实现
  res.json(response.success(null, '退出成功'));
});

module.exports = router;
