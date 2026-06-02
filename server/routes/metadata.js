const express = require('express');
const { authenticate } = require('../middleware/auth');
const { getCurrentDb } = require('../core/context');
const metadataCache = require('../core/metadata-cache');
const response = require('../utils/response');

const router = express.Router();

router.use(authenticate);

/**
 * GET /api/metadata/entities
 * 获取所有实体定义
 */
router.get('/entities', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const entities = await db('sys_entity').select('*');
    
    res.json(response.success(entities));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/metadata/entity/:entityName
 * 获取单个实体定义（含字段）
 */
router.get('/entity/:entityName', async (req, res, next) => {
  try {
    const { entityName } = req.params;
    const db = getCurrentDb();
    
    const entity = await db('sys_entity').where('entity_name', entityName).first();
    if (!entity) {
      return res.status(404).json(response.notFound('实体不存在'));
    }
    
    const fields = await db('sys_field')
      .where('entity_name', entityName)
      .orderBy('sort_order', 'asc')
      .select('*');
    
    res.json(response.success({
      ...entity,
      fields
    }));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/metadata/page/:pageCode
 * 获取页面配置
 */
router.get('/page/:pageCode', async (req, res, next) => {
  try {
    const { pageCode } = req.params;
    const db = getCurrentDb();
    
    const page = await db('sys_page').where('page_code', pageCode).first();
    if (!page) {
      return res.status(404).json(response.notFound('页面不存在'));
    }
    
    res.json(response.success(page));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/metadata/menu
 * 获取菜单树
 */
router.get('/menu', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const menus = await db('sys_menu')
      .where('is_visible', true)
      .orderBy('sort_order', 'asc')
      .select('*');
    
    // 构建树形结构
    const buildTree = (items, parentId = 0) => {
      return items
        .filter(item => item.parent_id === parentId)
        .map(item => ({
          ...item,
          children: buildTree(items, item.id)
        }));
    };
    
    const tree = buildTree(menus);
    res.json(response.success(tree));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/metadata/sequences
 * 获取编码规则列表
 */
router.get('/sequences', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const sequences = await db('sys_sequence').select('*');
    res.json(response.success(sequences));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/metadata/refresh
 * 刷新元数据缓存
 */
router.post('/refresh', async (req, res, next) => {
  try {
    const { tenantCode } = req.tenant;
    metadataCache.invalidate(tenantCode);
    await metadataCache.loadTenantMetadata(tenantCode);
    
    res.json(response.success(null, '缓存已刷新'));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
