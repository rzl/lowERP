/**
 * Admin Designer APIs
 * 实体设计器、页面设计器、工作流设计器的 CRUD + 发布接口
 */
const express = require('express');
const { authenticate } = require('../../middleware/auth');
const { getCurrentDb } = require('../../core/context');
const metadataCache = require('../../core/metadata-cache');
const response = require('../../utils/response');
const logger = require('../../utils/logger');

const router = express.Router();
router.use(authenticate);

// ==================== 实体设计器 ====================

/**
 * GET /api/admin/designer/entities
 * 获取实体列表（含字段数量）
 */
router.get('/entities', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const entities = await db('sys_entity').select('*').orderBy('id', 'desc');
    
    // 统计字段数量
    const fieldCounts = await db('sys_field')
      .select('entity_name')
      .count('* as count')
      .groupBy('entity_name');
    
    const countMap = {};
    fieldCounts.forEach(fc => { countMap[fc.entity_name] = fc.count; });
    
    res.json(response.success(entities.map(e => ({
      ...e,
      fieldCount: countMap[e.entity_name] || 0
    }))));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/designer/entities/:name
 * 获取单个实体详情（含字段列表）
 */
router.get('/entities/:name', async (req, res, next) => {
  try {
    const { name } = req.params;
    const db = getCurrentDb();
    
    const entity = await db('sys_entity').where('entity_name', name).first();
    if (!entity) {
      return res.status(404).json(response.notFound('实体不存在'));
    }
    
    const fields = await db('sys_field')
      .where('entity_name', name)
      .orderBy('sort_order', 'asc')
      .select('*');
    
    res.json(response.success({ ...entity, fields }));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/designer/entities
 * 创建实体
 */
router.post('/entities', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const {
      entity_name, display_name, description, table_name = 'biz_data',
      is_system = false, is_tree = false, tree_field, status_field,
      enable_workflow = false, enable_log = true, config_json
    } = req.body;
    
    if (!entity_name || !display_name) {
      return res.status(422).json(response.validationError([
        { field: 'entity_name', message: '实体编码不能为空' },
        { field: 'display_name', message: '显示名称不能为空' }
      ]));
    }
    
    // 检查是否已存在
    const exists = await db('sys_entity').where('entity_name', entity_name).first();
    if (exists) {
      return res.status(422).json(response.error(`实体 [${entity_name}] 已存在`, 422));
    }
    
    const [id] = await db('sys_entity').insert({
      entity_name, display_name, description, table_name,
      is_system, is_tree, tree_field, status_field,
      enable_workflow, enable_log,
      config_json: config_json ? JSON.stringify(config_json) : null
    });
    
    logger.info('创建实体', { entityName: entity_name, userId: req.user.id });
    res.json(response.success({ id, entity_name }, '实体创建成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/admin/designer/entities/:name
 * 更新实体
 */
router.put('/entities/:name', async (req, res, next) => {
  try {
    const { name } = req.params;
    const db = getCurrentDb();
    
    const entity = await db('sys_entity').where('entity_name', name).first();
    if (!entity) {
      return res.status(404).json(response.notFound('实体不存在'));
    }
    
    if (entity.is_system) {
      return res.status(403).json(response.error('系统实体不允许修改', 403));
    }
    
    const updates = {};
    const allowedFields = [
      'display_name', 'description', 'is_tree', 'tree_field', 'status_field',
      'enable_workflow', 'enable_log', 'config_json'
    ];
    allowedFields.forEach(f => {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    });
    
    if (updates.config_json && typeof updates.config_json === 'object') {
      updates.config_json = JSON.stringify(updates.config_json);
    }
    
    await db('sys_entity').where('entity_name', name).update(updates);
    
    logger.info('更新实体', { entityName: name, userId: req.user.id });
    res.json(response.success(null, '实体更新成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/designer/entities/:name
 * 删除实体（软删除：仅允许删除无数据的实体）
 */
router.delete('/entities/:name', async (req, res, next) => {
  try {
    const { name } = req.params;
    const db = getCurrentDb();
    
    const entity = await db('sys_entity').where('entity_name', name).first();
    if (!entity) {
      return res.status(404).json(response.notFound('实体不存在'));
    }
    
    if (entity.is_system) {
      return res.status(403).json(response.error('系统实体不允许删除', 403));
    }
    
    // 检查是否有业务数据
    const dataCount = await db('biz_data')
      .where('entity_name', name)
      .whereNull('deleted_at')
      .count('* as count')
      .first();
    
    if (dataCount.count > 0) {
      return res.status(422).json(response.error('该实体下已有业务数据，不允许删除', 422));
    }
    
    await db.transaction(async trx => {
      await trx('sys_field').where('entity_name', name).del();
      await trx('sys_entity').where('entity_name', name).del();
    });
    
    logger.info('删除实体', { entityName: name, userId: req.user.id });
    res.json(response.success(null, '实体删除成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/designer/entities/:name/publish
 * 发布实体（刷新元数据缓存）
 */
router.post('/entities/:name/publish', async (req, res, next) => {
  try {
    const { name } = req.params;
    const db = getCurrentDb();
    const tenantCode = req.headers['x-tenant-code'] || 'default';
    
    const entity = await db('sys_entity').where('entity_name', name).first();
    if (!entity) {
      return res.status(404).json(response.notFound('实体不存在'));
    }
    
    // 刷新缓存
    metadataCache.invalidate(tenantCode);
    await metadataCache.loadTenantMetadata(tenantCode);
    
    logger.info('发布实体', { entityName: name, tenantCode, userId: req.user.id });
    res.json(response.success(null, '实体发布成功'));
  } catch (err) {
    next(err);
  }
});

// ==================== 字段管理 ====================

/**
 * POST /api/admin/designer/entities/:name/fields
 * 添加字段
 */
router.post('/entities/:name/fields', async (req, res, next) => {
  try {
    const { name } = req.params;
    const db = getCurrentDb();
    
    const entity = await db('sys_entity').where('entity_name', name).first();
    if (!entity) {
      return res.status(404).json(response.notFound('实体不存在'));
    }
    
    const fieldData = req.body;
    if (!fieldData.field_name || !fieldData.display_name || !fieldData.data_type) {
      return res.status(422).json(response.validationError([
        { field: 'field_name', message: '字段编码不能为空' },
        { field: 'display_name', message: '字段显示名不能为空' },
        { field: 'data_type', message: '数据类型不能为空' }
      ]));
    }
    
    // 检查字段是否已存在
    const exists = await db('sys_field')
      .where({ entity_name: name, field_name: fieldData.field_name })
      .first();
    if (exists) {
      return res.status(422).json(response.error(`字段 [${fieldData.field_name}] 已存在`, 422));
    }
    
    // JSON 字段序列化
    ['enum_options', 'ref_filter'].forEach(key => {
      if (fieldData[key] && typeof fieldData[key] === 'object') {
        fieldData[key] = JSON.stringify(fieldData[key]);
      }
    });
    
    const [id] = await db('sys_field').insert({
      entity_name: name,
      ...fieldData
    });
    
    logger.info('添加字段', { entityName: name, fieldName: fieldData.field_name, userId: req.user.id });
    res.json(response.success({ id }, '字段添加成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/admin/designer/entities/:name/fields/:id
 * 更新字段
 */
router.put('/entities/:name/fields/:id', async (req, res, next) => {
  try {
    const { name, id } = req.params;
    const db = getCurrentDb();
    const fieldId = Number(id);
    
    const field = await db('sys_field')
      .where({ entity_name: name, id: fieldId })
      .first();
    if (!field) {
      return res.status(404).json(response.notFound('字段不存在'));
    }
    
    const updates = {};
    const allowedFields = [
      'display_name', 'description', 'data_type', 'data_length', 'data_precision',
      'is_required', 'is_unique', 'default_value', 'regex_pattern',
      'min_value', 'max_value', 'ref_entity', 'ref_field', 'ref_display',
      'ref_filter', 'enum_options', 'sort_order', 'is_searchable',
      'is_list_visible', 'is_form_visible', 'form_col_span', 'form_section',
      'list_width', 'list_sortable', 'compute_script', 'placeholder', 'help_text'
    ];
    allowedFields.forEach(f => {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    });
    
    ['enum_options', 'ref_filter'].forEach(key => {
      if (updates[key] && typeof updates[key] === 'object') {
        updates[key] = JSON.stringify(updates[key]);
      }
    });
    
    await db('sys_field').where('id', fieldId).update(updates);
    
    logger.info('更新字段', { entityName: name, fieldId, userId: req.user.id });
    res.json(response.success(null, '字段更新成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/designer/entities/:name/fields/:id
 * 删除字段
 */
router.delete('/entities/:name/fields/:id', async (req, res, next) => {
  try {
    const { name, id } = req.params;
    const db = getCurrentDb();
    const fieldId = Number(id);
    
    const field = await db('sys_field')
      .where({ entity_name: name, id: fieldId })
      .first();
    if (!field) {
      return res.status(404).json(response.notFound('字段不存在'));
    }
    
    await db('sys_field').where('id', fieldId).del();
    
    logger.info('删除字段', { entityName: name, fieldId, userId: req.user.id });
    res.json(response.success(null, '字段删除成功'));
  } catch (err) {
    next(err);
  }
});

// ==================== 页面设计器 ====================

/**
 * GET /api/admin/designer/pages
 * 获取页面列表
 */
router.get('/pages', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const pages = await db('sys_page').select('*').orderBy('id', 'desc');
    res.json(response.success(pages));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/designer/pages/:id
 * 获取页面详情
 */
router.get('/pages/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getCurrentDb();
    
    const page = await db('sys_page').where('id', id).first();
    if (!page) {
      return res.status(404).json(response.notFound('页面不存在'));
    }
    
    // 解析 JSON 配置
    ['list_config', 'form_config', 'detail_config', 'style_config'].forEach(key => {
      if (page[key]) {
        try { page[key] = JSON.parse(page[key]); } catch (e) {}
      }
    });
    
    res.json(response.success(page));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/designer/pages
 * 创建页面
 */
router.post('/pages', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const {
      page_code, page_name, page_type, entity_name, icon, description,
      list_config, form_config, detail_config, style_config, script_code,
      enable_mobile = true, enable_pc = true
    } = req.body;
    
    if (!page_code || !page_name || !page_type) {
      return res.status(422).json(response.validationError([
        { field: 'page_code', message: '页面编码不能为空' },
        { field: 'page_name', message: '页面名称不能为空' },
        { field: 'page_type', message: '页面类型不能为空' }
      ]));
    }
    
    const exists = await db('sys_page').where('page_code', page_code).first();
    if (exists) {
      return res.status(422).json(response.error(`页面 [${page_code}] 已存在`, 422));
    }
    
    const [id] = await db('sys_page').insert({
      page_code, page_name, page_type, entity_name, icon, description,
      list_config: list_config ? JSON.stringify(list_config) : null,
      form_config: form_config ? JSON.stringify(form_config) : null,
      detail_config: detail_config ? JSON.stringify(detail_config) : null,
      style_config: style_config ? JSON.stringify(style_config) : null,
      script_code, enable_mobile, enable_pc
    });
    
    logger.info('创建页面', { pageCode: page_code, userId: req.user.id });
    res.json(response.success({ id, page_code }, '页面创建成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/admin/designer/pages/:id
 * 更新页面
 */
router.put('/pages/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getCurrentDb();
    const pageId = Number(id);
    
    const page = await db('sys_page').where('id', pageId).first();
    if (!page) {
      return res.status(404).json(response.notFound('页面不存在'));
    }
    
    const updates = {};
    const allowedFields = [
      'page_name', 'page_type', 'entity_name', 'icon', 'description',
      'list_config', 'form_config', 'detail_config', 'style_config',
      'script_code', 'enable_mobile', 'enable_pc'
    ];
    allowedFields.forEach(f => {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    });
    
    ['list_config', 'form_config', 'detail_config', 'style_config'].forEach(key => {
      if (updates[key] && typeof updates[key] === 'object') {
        updates[key] = JSON.stringify(updates[key]);
      }
    });
    
    await db('sys_page').where('id', pageId).update(updates);
    
    logger.info('更新页面', { pageId, userId: req.user.id });
    res.json(response.success(null, '页面更新成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/designer/pages/:id
 * 删除页面
 */
router.delete('/pages/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getCurrentDb();
    const pageId = Number(id);
    
    const page = await db('sys_page').where('id', pageId).first();
    if (!page) {
      return res.status(404).json(response.notFound('页面不存在'));
    }
    
    // 检查是否被菜单引用
    const menuRef = await db('sys_menu').where('page_code', page.page_code).first();
    if (menuRef) {
      return res.status(422).json(response.error('该页面已被菜单引用，请先删除关联菜单', 422));
    }
    
    await db('sys_page').where('id', pageId).del();
    
    logger.info('删除页面', { pageId, pageCode: page.page_code, userId: req.user.id });
    res.json(response.success(null, '页面删除成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/designer/pages/:id/publish
 * 发布页面（刷新缓存），可选自动生成菜单
 */
router.post('/pages/:id/publish', async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getCurrentDb();
    const tenantCode = req.headers['x-tenant-code'] || 'default';
    const { autoCreateMenu = false, parentMenuId = 0 } = req.body;
    
    const page = await db('sys_page').where('id', id).first();
    if (!page) {
      return res.status(404).json(response.notFound('页面不存在'));
    }
    
    // 自动生成菜单项
    if (autoCreateMenu) {
      const existingMenu = await db('sys_menu')
        .where('page_code', page.page_code)
        .first();
      
      if (existingMenu) {
        // 更新现有菜单
        await db('sys_menu').where('id', existingMenu.id).update({
          menu_name: page.page_name,
          menu_code: page.page_code,
          parent_id: parentMenuId || existingMenu.parent_id,
          updated_at: new Date()
        });
      } else {
        // 获取同级最大排序号
        const maxSort = await db('sys_menu')
          .where('parent_id', parentMenuId || 0)
          .max('sort_order as max')
          .first();
        
        // 创建新菜单
        await db('sys_menu').insert({
          parent_id: parentMenuId || 0,
          menu_name: page.page_name,
          menu_code: page.page_code,
          menu_type: 'page',
          page_code: page.page_code,
          icon: 'Document',
          sort_order: (maxSort.max || 0) + 1,
          is_visible: true,
          is_system: false
        });
      }
    }
    
    metadataCache.invalidate(tenantCode);
    await metadataCache.loadTenantMetadata(tenantCode);
    
    logger.info('发布页面', { pageId: id, tenantCode, autoCreateMenu, userId: req.user.id });
    res.json(response.success(null, '页面发布成功'));
  } catch (err) {
    next(err);
  }
});

// ==================== 工作流设计器 ====================

/**
 * GET /api/admin/designer/workflows
 * 获取工作流列表
 */
router.get('/workflows', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const workflows = await db('sys_workflow').select('*').orderBy('id', 'desc');
    res.json(response.success(workflows));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/designer/workflows/:id
 * 获取工作流详情
 */
router.get('/workflows/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getCurrentDb();
    
    const workflow = await db('sys_workflow').where('id', id).first();
    if (!workflow) {
      return res.status(404).json(response.notFound('工作流不存在'));
    }
    
    if (workflow.flow_config) {
      try { workflow.flow_config = JSON.parse(workflow.flow_config); } catch (e) {}
    }
    
    res.json(response.success(workflow));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/designer/workflows
 * 创建工作流
 */
router.post('/workflows', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const {
      workflow_code, workflow_name, entity_name, description,
      is_enabled = true, flow_config
    } = req.body;
    
    if (!workflow_code || !workflow_name || !entity_name) {
      return res.status(422).json(response.validationError([
        { field: 'workflow_code', message: '工作流编码不能为空' },
        { field: 'workflow_name', message: '工作流名称不能为空' },
        { field: 'entity_name', message: '关联实体不能为空' }
      ]));
    }
    
    const exists = await db('sys_workflow').where('workflow_code', workflow_code).first();
    if (exists) {
      return res.status(422).json(response.error(`工作流 [${workflow_code}] 已存在`, 422));
    }
    
    const [id] = await db('sys_workflow').insert({
      workflow_code, workflow_name, entity_name, description,
      is_enabled,
      flow_config: flow_config ? JSON.stringify(flow_config) : '{}'
    });
    
    logger.info('创建工作流', { workflowCode: workflow_code, userId: req.user.id });
    res.json(response.success({ id, workflow_code }, '工作流创建成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/admin/designer/workflows/:id
 * 更新工作流
 */
router.put('/workflows/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getCurrentDb();
    const workflowId = Number(id);
    
    const workflow = await db('sys_workflow').where('id', workflowId).first();
    if (!workflow) {
      return res.status(404).json(response.notFound('工作流不存在'));
    }
    
    const updates = {};
    const allowedFields = [
      'workflow_name', 'entity_name', 'description', 'is_enabled', 'flow_config'
    ];
    allowedFields.forEach(f => {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    });
    
    if (updates.flow_config && typeof updates.flow_config === 'object') {
      updates.flow_config = JSON.stringify(updates.flow_config);
    }
    
    await db('sys_workflow').where('id', workflowId).update(updates);
    
    logger.info('更新工作流', { workflowId, userId: req.user.id });
    res.json(response.success(null, '工作流更新成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/designer/workflows/:id
 * 删除工作流
 */
router.delete('/workflows/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getCurrentDb();
    const workflowId = Number(id);
    
    const workflow = await db('sys_workflow').where('id', workflowId).first();
    if (!workflow) {
      return res.status(404).json(response.notFound('工作流不存在'));
    }
    
    // 检查是否有运行中的实例
    const running = await db('sys_workflow_instance')
      .where('workflow_id', workflowId)
      .where('status', 'running')
      .count('* as count')
      .first();
    
    if (running.count > 0) {
      return res.status(422).json(response.error('该工作流有运行中的实例，不允许删除', 422));
    }
    
    await db('sys_workflow').where('id', workflowId).del();
    
    logger.info('删除工作流', { workflowId, userId: req.user.id });
    res.json(response.success(null, '工作流删除成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/designer/workflows/:id/publish
 * 发布工作流（启用）
 */
router.post('/workflows/:id/publish', async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getCurrentDb();
    const tenantCode = req.headers['x-tenant-code'] || 'default';
    
    const workflow = await db('sys_workflow').where('id', id).first();
    if (!workflow) {
      return res.status(404).json(response.notFound('工作流不存在'));
    }
    
    // 启用工作流
    await db('sys_workflow').where('id', id).update({ is_enabled: true });
    
    metadataCache.invalidate(tenantCode);
    await metadataCache.loadTenantMetadata(tenantCode);
    
    logger.info('发布工作流', { workflowId: id, tenantCode, userId: req.user.id });
    res.json(response.success(null, '工作流发布成功'));
  } catch (err) {
    next(err);
  }
});

// ==================== 菜单管理 ====================

/**
 * GET /api/admin/designer/menus
 * 获取菜单树
 */
router.get('/menus', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const menus = await db('sys_menu')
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
    
    res.json(response.success(buildTree(menus)));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/designer/menus
 * 创建菜单
 */
router.post('/menus', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const {
      parent_id = 0, menu_name, menu_code, menu_type = 'page',
      page_code, icon, sort_order, permission_code, is_visible = true
    } = req.body;
    
    if (!menu_name || !menu_code) {
      return res.status(422).json(response.validationError([
        { field: 'menu_name', message: '菜单名称不能为空' },
        { field: 'menu_code', message: '菜单编码不能为空' }
      ]));
    }
    
    const exists = await db('sys_menu').where('menu_code', menu_code).first();
    if (exists) {
      return res.status(422).json(response.error(`菜单编码 [${menu_code}] 已存在`, 422));
    }
    
    const [id] = await db('sys_menu').insert({
      parent_id, menu_name, menu_code, menu_type,
      page_code, icon, sort_order, permission_code, is_visible
    });
    
    logger.info('创建菜单', { menuCode: menu_code, userId: req.user.id });
    res.json(response.success({ id, menu_code }, '菜单创建成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/admin/designer/menus/:id
 * 更新菜单
 */
router.put('/menus/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getCurrentDb();
    const menuId = Number(id);
    
    const menu = await db('sys_menu').where('id', menuId).first();
    if (!menu) {
      return res.status(404).json(response.notFound('菜单不存在'));
    }
    
    const updates = {};
    const allowedFields = [
      'parent_id', 'menu_name', 'menu_code', 'menu_type',
      'page_code', 'icon', 'sort_order', 'permission_code', 'is_visible'
    ];
    allowedFields.forEach(f => {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    });
    
    await db('sys_menu').where('id', menuId).update(updates);
    
    logger.info('更新菜单', { menuId, userId: req.user.id });
    res.json(response.success(null, '菜单更新成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/designer/menus/:id
 * 删除菜单
 */
router.delete('/menus/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getCurrentDb();
    const menuId = Number(id);
    
    const menu = await db('sys_menu').where('id', menuId).first();
    if (!menu) {
      return res.status(404).json(response.notFound('菜单不存在'));
    }
    
    if (menu.is_system) {
      return res.status(403).json(response.error('系统菜单不允许删除', 403));
    }
    
    // 检查是否有子菜单
    const children = await db('sys_menu').where('parent_id', menuId).count('* as count').first();
    if (children.count > 0) {
      return res.status(422).json(response.error('该菜单下有子菜单，请先删除子菜单', 422));
    }
    
    await db('sys_menu').where('id', menuId).del();
    
    logger.info('删除菜单', { menuId, userId: req.user.id });
    res.json(response.success(null, '菜单删除成功'));
  } catch (err) {
    next(err);
  }
});

// ==================== 版本控制 ====================

/**
 * POST /api/admin/designer/snapshots
 * 创建版本快照
 */
router.post('/snapshots', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const { objectType, objectCode, versionName, changeSummary } = req.body;
    const userId = req.user?.id;
    
    if (!objectType || !objectCode) {
      return res.status(422).json(response.validationError([
        { field: 'objectType', message: '对象类型不能为空' },
        { field: 'objectCode', message: '对象编码不能为空' }
      ]));
    }
    
    // 根据类型查询当前数据
    let snapshotData = {};
    
    if (objectType === 'entity') {
      const entity = await db('sys_entity').where('entity_name', objectCode).first();
      if (!entity) return res.status(404).json(response.notFound('实体不存在'));
      const fields = await db('sys_field').where('entity_name', objectCode).orderBy('sort_order', 'asc');
      snapshotData = { entity, fields };
    } else if (objectType === 'page') {
      const page = await db('sys_page').where('page_code', objectCode).first();
      if (!page) return res.status(404).json(response.notFound('页面不存在'));
      snapshotData = { page };
    } else if (objectType === 'workflow') {
      const workflow = await db('sys_workflow').where('workflow_code', objectCode).first();
      if (!workflow) return res.status(404).json(response.notFound('工作流不存在'));
      snapshotData = { workflow };
    } else if (objectType === 'menu') {
      const menu = await db('sys_menu').where('menu_code', objectCode).first();
      if (!menu) return res.status(404).json(response.notFound('菜单不存在'));
      snapshotData = { menu };
    } else {
      return res.status(422).json(response.error('不支持的对象类型', 422));
    }
    
    // 生成版本号
    const lastVersion = await db('sys_version_history')
      .where({ object_type: objectType, object_code: objectCode })
      .max('version_no as max')
      .first();
    const versionNo = (lastVersion.max || 0) + 1;
    
    const [id] = await db('sys_version_history').insert({
      object_type: objectType,
      object_code: objectCode,
      version_no: versionNo,
      version_name: versionName || `v${versionNo}`,
      snapshot_json: JSON.stringify(snapshotData),
      change_summary: changeSummary || '',
      created_by: userId
    });
    
    logger.info('创建版本快照', { objectType, objectCode, versionNo, userId });
    res.json(response.success({ id, versionNo }, '版本快照创建成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/designer/versions
 * 获取版本列表
 */
router.get('/versions', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const { type, code } = req.query;
    
    if (!type || !code) {
      return res.status(422).json(response.error('缺少 type 或 code 参数', 422));
    }
    
    const versions = await db('sys_version_history')
      .where({ object_type: type, object_code: code })
      .orderBy('version_no', 'desc')
      .select('id', 'version_no', 'version_name', 'change_summary', 'created_by', 'created_at');
    
    res.json(response.success(versions));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/designer/versions/:id
 * 获取版本详情
 */
router.get('/versions/:id', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const { id } = req.params;
    
    const version = await db('sys_version_history').where('id', id).first();
    if (!version) {
      return res.status(404).json(response.notFound('版本不存在'));
    }
    
    if (version.snapshot_json) {
      try { version.snapshot_json = JSON.parse(version.snapshot_json); } catch {}
    }
    
    res.json(response.success(version));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/designer/versions/:id/rollback
 * 回滚到指定版本
 */
router.post('/versions/:id/rollback', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const { id } = req.params;
    const userId = req.user?.id;
    
    const version = await db('sys_version_history').where('id', id).first();
    if (!version) {
      return res.status(404).json(response.notFound('版本不存在'));
    }
    
    let snapshot;
    try {
      snapshot = JSON.parse(version.snapshot_json);
    } catch {
      return res.status(422).json(response.error('版本快照数据损坏', 422));
    }
    
    const { object_type, object_code } = version;
    const tenantCode = req.headers['x-tenant-code'] || 'default';
    
    await db.transaction(async trx => {
      if (object_type === 'entity') {
        const { entity, fields } = snapshot;
        // 更新实体
        await trx('sys_entity').where('entity_name', object_code).update({
          display_name: entity.display_name,
          description: entity.description,
          is_tree: entity.is_tree,
          tree_field: entity.tree_field,
          status_field: entity.status_field,
          enable_workflow: entity.enable_workflow,
          enable_log: entity.enable_log,
          config_json: entity.config_json,
          updated_at: new Date()
        });
        // 删除旧字段
        await trx('sys_field').where('entity_name', object_code).del();
        // 插入快照字段
        if (fields?.length) {
          for (const field of fields) {
            const fieldData = { ...field };
            delete fieldData.id;
            delete fieldData.created_at;
            delete fieldData.updated_at;
            await trx('sys_field').insert(fieldData);
          }
        }
      } else if (object_type === 'page') {
        const { page } = snapshot;
        await trx('sys_page').where('page_code', object_code).update({
          page_name: page.page_name,
          page_type: page.page_type,
          entity_name: page.entity_name,
          icon: page.icon,
          description: page.description,
          list_config: page.list_config,
          form_config: page.form_config,
          detail_config: page.detail_config,
          style_config: page.style_config,
          script_code: page.script_code,
          enable_mobile: page.enable_mobile,
          enable_pc: page.enable_pc,
          updated_at: new Date()
        });
      } else if (object_type === 'workflow') {
        const { workflow } = snapshot;
        await trx('sys_workflow').where('workflow_code', object_code).update({
          workflow_name: workflow.workflow_name,
          entity_name: workflow.entity_name,
          description: workflow.description,
          is_enabled: workflow.is_enabled,
          flow_config: workflow.flow_config,
          updated_at: new Date()
        });
      } else if (object_type === 'menu') {
        const { menu } = snapshot;
        await trx('sys_menu').where('menu_code', object_code).update({
          parent_id: menu.parent_id,
          menu_name: menu.menu_name,
          menu_type: menu.menu_type,
          page_code: menu.page_code,
          icon: menu.icon,
          sort_order: menu.sort_order,
          permission_code: menu.permission_code,
          is_visible: menu.is_visible,
          updated_at: new Date()
        });
      }
    });
    
    // 刷新缓存
    metadataCache.invalidate(tenantCode);
    await metadataCache.loadTenantMetadata(tenantCode);
    
    logger.info('回滚版本', { versionId: id, objectType: object_type, objectCode: object_code, userId });
    res.json(response.success(null, `已回滚到 ${version.version_name}`));
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/designer/versions/:id
 * 删除版本
 */
router.delete('/versions/:id', async (req, res, next) => {
  try {
    const db = getCurrentDb();
    const { id } = req.params;
    
    const version = await db('sys_version_history').where('id', id).first();
    if (!version) {
      return res.status(404).json(response.notFound('版本不存在'));
    }
    
    await db('sys_version_history').where('id', id).del();
    
    logger.info('删除版本', { versionId: id, userId: req.user.id });
    res.json(response.success(null, '版本删除成功'));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
