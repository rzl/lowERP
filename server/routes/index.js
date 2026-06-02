const express = require('express');

// 导入各模块路由
const authRoutes = require('./auth');
const entityRoutes = require('./entity');
const metadataRoutes = require('./metadata');
const workflowRoutes = require('./workflow');
const tenantAdminRoutes = require('./admin/tenant');
const designerRoutes = require('./admin/designer');

const router = express.Router();

// 健康检查
router.get('/health', (req, res) => {
  res.json({ code: 200, message: 'ok', timestamp: new Date().toISOString() });
});

// 认证相关
router.use('/auth', authRoutes);

// 业务实体CRUD
router.use('/entity', entityRoutes);

// 元数据查询
router.use('/metadata', metadataRoutes);

// 工作流
router.use('/workflow', workflowRoutes);

// 平台管理（超管）
router.use('/admin/tenant', tenantAdminRoutes);

// 设计器接口（需要租户上下文）
router.use('/admin/designer', designerRoutes);

module.exports = router;
