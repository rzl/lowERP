const express = require('express');
const bcrypt = require('bcryptjs');
const Joi = require('joi');
const { getPlatformDb, createTenantDatabase } = require('../../core/db');
const { authenticate } = require('../../middleware/auth');
const response = require('../../utils/response');
const logger = require('../../utils/logger');

const router = express.Router();

// 平台管理接口需要平台管理员认证
// 简化处理：复用认证中间件，实际生产应增加平台级权限校验
router.use(authenticate);

// 创建租户校验Schema
const createTenantSchema = Joi.object({
  tenantName: Joi.string().required().min(2).max(100),
  tenantCode: Joi.string().required().min(3).max(30).pattern(/^[a-z0-9_]+$/),
  packageType: Joi.string().valid('free', 'standard', 'pro', 'enterprise').default('standard'),
  expireDate: Joi.date().allow('', null),
  adminUsername: Joi.string().min(2).max(50).allow('').default('admin'),
  adminPassword: Joi.string().min(6).max(50).allow('').default('123456'),
  adminEmail: Joi.string().email().allow('', null),
  adminPhone: Joi.string().allow('', null)
});

/**
 * GET /api/admin/tenant
 * 租户列表
 */
router.get('/', async (req, res, next) => {
  try {
    const db = getPlatformDb();
    const { page = 1, pageSize = 20 } = req.query;
    
    const offset = (page - 1) * pageSize;
    
    const list = await db('sys_tenant')
      .orderBy('created_at', 'desc')
      .limit(pageSize)
      .offset(offset);
    
    const countResult = await db('sys_tenant').count('* as total').first();
    
    res.json(response.success({
      list,
      pagination: {
        page: Number(page),
        pageSize: Number(pageSize),
        total: countResult.total,
        totalPages: Math.ceil(countResult.total / pageSize)
      }
    }));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/tenant
 * 创建租户
 */
router.post('/', async (req, res, next) => {
  try {
    const { error, value } = createTenantSchema.validate(req.body);
    if (error) {
      return res.status(422).json(response.validationError(
        error.details.map(d => ({ field: d.path.join('.'), message: d.message }))
      ));
    }
    
    const db = getPlatformDb();
    
    // 检查租户编码是否已存在
    const exists = await db('sys_tenant').where('tenant_code', value.tenantCode).first();
    if (exists) {
      return res.status(409).json(response.error('租户编码已存在', 409));
    }
    
    const dbPath = `./data/tenants/${value.tenantCode}/erp.db`;
    const storagePath = `./data/tenants/${value.tenantCode}/files`;
    
    const adminUsername = value.adminUsername || 'admin';
    
    // 1. 在平台库创建租户记录
    const [tenantId] = await db('sys_tenant').insert({
      tenant_code: value.tenantCode,
      tenant_name: value.tenantName,
      package_type: value.packageType,
      expire_date: value.expireDate || null,
      admin_username: adminUsername,
      admin_email: value.adminEmail || null,
      admin_phone: value.adminPhone || null,
      db_path: dbPath,
      storage_path: storagePath
    });
    
    // 2. 创建租户数据库并执行迁移
    await createTenantDatabase(value.tenantCode);
    
    // 3. 创建/更新租户管理员账号
    const tenantDb = require('../../core/db').getTenantDb(value.tenantCode);
    const hash = await bcrypt.hash(value.adminPassword, 10);
    
    const existingUser = await tenantDb('sys_user').where('username', adminUsername).first();
    if (existingUser) {
      await tenantDb('sys_user').where('id', existingUser.id).update({
        password_hash: hash,
        real_name: '管理员'
      });
    } else {
      const [newUserId] = await tenantDb('sys_user').insert({
        username: adminUsername,
        password_hash: hash,
        real_name: '管理员',
        status: 'active'
      });
      // 关联超级管理员角色
      const superAdminRole = await tenantDb('sys_role').where('role_code', 'super_admin').first();
      if (superAdminRole) {
        await tenantDb('sys_user_role').insert({
          user_id: newUserId,
          role_id: superAdminRole.id
        });
      }
    }
    
    logger.info('租户创建成功', { tenantCode: value.tenantCode, tenantId });
    
    res.json(response.success({
      id: tenantId,
      tenantCode: value.tenantCode,
      tenantName: value.tenantName
    }, '租户创建成功'));
    
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/tenant/:id
 * 租户详情
 */
router.get('/:id', async (req, res, next) => {
  try {
    const db = getPlatformDb();
    const tenant = await db('sys_tenant').where('id', req.params.id).first();
    
    if (!tenant) {
      return res.status(404).json(response.notFound('租户不存在'));
    }
    
    res.json(response.success(tenant));
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/admin/tenant/:id
 * 更新租户
 */
router.put('/:id', async (req, res, next) => {
  try {
    const db = getPlatformDb();
    const { status, tenantName, expireDate, adminUsername, adminPassword } = req.body;
    
    const tenant = await db('sys_tenant').where('id', req.params.id).first();
    if (!tenant) {
      return res.status(404).json(response.notFound('租户不存在'));
    }
    
    const updateData = {};
    if (status) updateData.status = status;
    if (tenantName) updateData.tenant_name = tenantName;
    if (expireDate !== undefined) updateData.expire_date = expireDate || null;
    if (adminUsername) updateData.admin_username = adminUsername;
    updateData.updated_at = new Date();
    
    await db('sys_tenant').where('id', req.params.id).update(updateData);
    
    // 如果提供了密码，更新租户数据库中的管理员密码
    if (adminPassword && adminPassword.length >= 6) {
      const tenantDb = require('../../core/db').getTenantDb(tenant.tenant_code);
      const hash = await bcrypt.hash(adminPassword, 10);
      const targetUsername = adminUsername || tenant.admin_username || 'admin';
      
      const existingUser = await tenantDb('sys_user').where('username', targetUsername).first();
      if (existingUser) {
        await tenantDb('sys_user').where('id', existingUser.id).update({
          password_hash: hash,
          real_name: '管理员'
        });
      } else {
        const [newUserId] = await tenantDb('sys_user').insert({
          username: targetUsername,
          password_hash: hash,
          real_name: '管理员',
          status: 'active'
        });
        const superAdminRole = await tenantDb('sys_role').where('role_code', 'super_admin').first();
        if (superAdminRole) {
          await tenantDb('sys_user_role').insert({
            user_id: newUserId,
            role_id: superAdminRole.id
          });
        }
      }
    }
    
    res.json(response.success(null, '更新成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/tenant/:id/backup
 * 手动备份租户数据库
 */
router.post('/:id/backup', async (req, res, next) => {
  try {
    const db = getPlatformDb();
    const tenant = await db('sys_tenant').where('id', req.params.id).first();
    
    if (!tenant) {
      return res.status(404).json(response.notFound('租户不存在'));
    }
    
    const fs = require('fs');
    const path = require('path');
    const dayjs = require('dayjs');
    
    const backupDir = `./data/backups/${tenant.tenant_code}`;
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    
    const backupPath = path.join(backupDir, `backup_${dayjs().format('YYYYMMDDHHmmss')}.db`);
    fs.copyFileSync(tenant.db_path, backupPath);
    
    res.json(response.success({ backupPath }, '备份成功'));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
