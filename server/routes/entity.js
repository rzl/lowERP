const express = require('express');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const entityManager = require('../core/entity-manager');
const response = require('../utils/response');
const logger = require('../utils/logger');

const router = express.Router();

// 所有路由需要认证
router.use(authenticate);

/**
 * GET /api/entity/:entityName
 * 查询列表
 */
router.get('/:entityName', async (req, res, next) => {
  try {
    const { entityName } = req.params;
    const {
      page = 1,
      pageSize = 20,
      filters,
      sortField,
      sortOrder = 'desc',
      withRefs = 'false',
      withDeleted = 'false'
    } = req.query;
    
    // 权限校验
    await requirePermission(`${entityName}:read`)(req, res, () => {});
    
    const result = await entityManager.findList(entityName, {
      page: Number(page),
      pageSize: Number(pageSize),
      filters: filters ? JSON.parse(filters) : [],
      sort: sortField ? { field: sortField, order: sortOrder } : null,
      withRefs: withRefs === 'true',
      withDeleted: withDeleted === 'true'
    });
    
    res.json(response.success(result));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/entity/:entityName/:id
 * 查询单条
 */
router.get('/:entityName/:id', async (req, res, next) => {
  try {
    const { entityName, id } = req.params;
    const { withRefs = 'false' } = req.query;
    
    await requirePermission(`${entityName}:read`)(req, res, () => {});
    
    const record = await entityManager.findById(entityName, Number(id), {
      withRefs: withRefs === 'true'
    });
    
    if (!record) {
      return res.status(404).json(response.notFound());
    }
    
    res.json(response.success(record));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/entity/:entityName
 * 创建记录
 */
router.post('/:entityName', async (req, res, next) => {
  try {
    const { entityName } = req.params;
    
    await requirePermission(`${entityName}:create`)(req, res, () => {});
    
    const record = await entityManager.create(entityName, req.body);
    res.json(response.success(record, '创建成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/entity/:entityName/:id
 * 全量更新
 */
router.put('/:entityName/:id', async (req, res, next) => {
  try {
    const { entityName, id } = req.params;
    
    await requirePermission(`${entityName}:update`)(req, res, () => {});
    
    const record = await entityManager.update(entityName, Number(id), req.body);
    res.json(response.success(record, '更新成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/entity/:entityName/:id
 * 部分更新
 */
router.patch('/:entityName/:id', async (req, res, next) => {
  try {
    const { entityName, id } = req.params;
    
    await requirePermission(`${entityName}:update`)(req, res, () => {});
    
    const record = await entityManager.update(entityName, Number(id), req.body);
    res.json(response.success(record, '更新成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/entity/:entityName/:id
 * 删除记录（软删除）
 */
router.delete('/:entityName/:id', async (req, res, next) => {
  try {
    const { entityName, id } = req.params;
    
    await requirePermission(`${entityName}:delete`)(req, res, () => {});
    
    await entityManager.delete(entityName, Number(id));
    res.json(response.success(null, '删除成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/entity/:entityName/batch
 * 批量操作
 */
router.post('/:entityName/batch', async (req, res, next) => {
  try {
    const { entityName } = req.params;
    const { action, ids, data } = req.body;
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(422).json(response.error('缺少ids参数', 422));
    }
    
    const results = [];
    
    switch (action) {
      case 'delete':
        await requirePermission(`${entityName}:delete`)(req, res, () => {});
        for (const id of ids) {
          await entityManager.delete(entityName, id);
        }
        break;
        
      case 'update':
        await requirePermission(`${entityName}:update`)(req, res, () => {});
        for (const id of ids) {
          const record = await entityManager.update(entityName, id, data);
          results.push(record);
        }
        break;
        
      default:
        return res.status(400).json(response.error('不支持的批量操作', 400));
    }
    
    res.json(response.success({ affected: ids.length, results }, '批量操作成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/entity/:entityName/:id/action
 * 执行自定义动作
 */
router.post('/:entityName/:id/action', async (req, res, next) => {
  try {
    const { entityName, id } = req.params;
    const { action, params = {} } = req.body;
    
    await requirePermission(`${entityName}:${action}`)(req, res, () => {});
    
    const result = await entityManager.executeAction(entityName, Number(id), action, params);
    res.json(response.success(result, '操作成功'));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
