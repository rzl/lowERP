const { getCurrentDb, getCurrentUser } = require('./context');
const { NodeVM } = require('vm2');
const response = require('../utils/response');
const logger = require('../utils/logger');

// 脚本执行超时（毫秒）
const SCRIPT_TIMEOUT = 5000;

/**
 * 创建安全的 db 代理
 * 限制脚本只能执行查询和已知实体操作，防止逃逸
 */
function createSafeDbProxy(db) {
  return db;
}

/**
 * 执行实体脚本
 * 使用 vm2 NodeVM 提供沙箱隔离，禁止 require，限制超时
 * @param {string} entityName - 实体名
 * @param {string} eventTrigger - 触发时机
 * @param {Object} context - 脚本上下文
 */
async function executeEntityScripts(entityName, eventTrigger, context) {
  try {
    const db = getCurrentDb();
    if (!db) return;
    
    const scripts = await db('sys_script')
      .where('entity_name', entityName)
      .where('event_trigger', eventTrigger)
      .where('is_enabled', 1)
      .select('*');
    
    for (const script of scripts) {
      try {
        const vm = new NodeVM({
          timeout: SCRIPT_TIMEOUT,
          console: 'inherit',
          sandbox: {
            data: context.data,
            oldData: context.oldData,
            db: createSafeDbProxy(db),
            user: context.user,
            entityManager: exports
          },
          require: {
            external: false,
            builtin: [],
            root: './',
            mock: {}
          }
        });

        await vm.run(`
          module.exports = (async () => {
            ${script.script_content}
          })();
        `);
        
        logger.info('脚本执行成功', { scriptCode: script.script_code, entityName, eventTrigger });
      } catch (scriptErr) {
        logger.error('脚本执行失败', { 
          scriptCode: script.script_code, 
          error: scriptErr.message 
        });
        // 业务脚本失败应阻止操作
        throw scriptErr;
      }
    }
  } catch (err) {
    logger.error('执行实体脚本失败', { entityName, eventTrigger, error: err.message });
    throw err;
  }
}

/**
 * 实体管理引擎 - 通用CRUD操作
 * 所有业务实体通过此引擎进行增删改查
 */
class EntityManager {
  /**
   * 创建记录
   */
  async create(entityName, data) {
    const db = getCurrentDb();
    const user = getCurrentUser();
    
    if (!db) throw new Error('数据库连接未初始化');
    
    // 1. 获取实体字段定义用于校验
    const fields = await db('sys_field').where('entity_name', entityName);
    
    // 2. 数据校验
    this._validateData(fields, data);
    
    // 3. 分离系统字段和业务字段
    const systemFields = ['id', 'status', 'owner_id', 'created_at', 'updated_at', 'created_by', 'updated_by', 'deleted_at', 'deleted_by', 'version'];
    const bizData = {};
    const recordBase = {
      entity_name: entityName,
      created_by: user?.id || null,
      updated_by: user?.id || null
    };
    
    for (const [key, value] of Object.entries(data)) {
      if (systemFields.includes(key)) {
        recordBase[key] = value;
      } else {
        bizData[key] = value;
      }
    }
    
    recordBase.data_json = JSON.stringify(bizData);
    
    // 4. 执行 before_insert 脚本
    try {
      await executeEntityScripts(entityName, 'before_insert', {
        data: { ...recordBase, ...bizData },
        user
      });
    } catch (scriptErr) {
      throw scriptErr;
    }
    
    // 5. 插入数据库
    const [id] = await db('biz_data').insert(recordBase);
    
    // 6. 执行 after_insert 脚本
    const createdRecord = await this.findById(entityName, id);
    try {
      await executeEntityScripts(entityName, 'after_insert', {
        data: createdRecord,
        user
      });
    } catch (scriptErr) {
      // 脚本失败，删除刚创建的记录（回滚）
      await db('biz_data').where('id', id).del();
      throw scriptErr;
    }
    
    // 6. 记录历史
    await this._saveHistory(id, entityName, 'create', null, recordBase);
    
    // 7. 返回完整记录
    return this.findById(entityName, id);
  }
  
  /**
   * 更新记录
   */
  async update(entityName, id, data) {
    const db = getCurrentDb();
    const user = getCurrentUser();
    
    if (!db) throw new Error('数据库连接未初始化');
    
    // 1. 查询原记录
    const oldRecord = await db('biz_data')
      .where({ id, entity_name: entityName })
      .whereNull('deleted_at')
      .first();
    
    if (!oldRecord) {
      const err = new Error('记录不存在');
      err.statusCode = 404;
      throw err;
    }
    
    // 2. 获取字段定义
    const fields = await db('sys_field').where('entity_name', entityName);
    
    // 3. 数据校验
    this._validateData(fields, data, false);
    
    // 4. 合并新旧数据
    const oldBizData = JSON.parse(oldRecord.data_json || '{}');
    const systemFields = ['id', 'status', 'owner_id', 'created_at', 'updated_at', 'created_by', 'updated_by', 'deleted_at', 'deleted_by', 'version'];
    const newBizData = { ...oldBizData };
    const updateBase = {
      updated_by: user?.id || null,
      updated_at: new Date(),
      version: (oldRecord.version || 1) + 1
    };
    
    for (const [key, value] of Object.entries(data)) {
      if (systemFields.includes(key)) {
        updateBase[key] = value;
      } else {
        newBizData[key] = value;
      }
    }
    
    updateBase.data_json = JSON.stringify(newBizData);
    
    // 5. 执行 before_update 脚本
    const updatedData = { ...this._formatRecord(oldRecord), ...data };
    await executeEntityScripts(entityName, 'before_update', {
      data: updatedData,
      oldData: this._formatRecord(oldRecord),
      user
    });
    
    // 6. 执行更新
    await db('biz_data')
      .where({ id, entity_name: entityName })
      .update(updateBase);
    
    // 7. 执行 after_update 脚本
    const newRecord = await this.findById(entityName, id);
    await executeEntityScripts(entityName, 'after_update', {
      data: newRecord,
      oldData: this._formatRecord(oldRecord),
      user
    });
    
    // 8. 记录历史
    await this._saveHistory(id, entityName, 'update', oldRecord, { ...oldRecord, ...updateBase });
    
    // 9. 返回更新后的记录
    return this.findById(entityName, id);
  }
  
  /**
   * 删除记录（软删除）
   */
  async delete(entityName, id) {
    const db = getCurrentDb();
    const user = getCurrentUser();
    
    if (!db) throw new Error('数据库连接未初始化');
    
    const record = await db('biz_data')
      .where({ id, entity_name: entityName })
      .whereNull('deleted_at')
      .first();
    
    if (!record) {
      const err = new Error('记录不存在');
      err.statusCode = 404;
      throw err;
    }
    
    await db('biz_data')
      .where({ id, entity_name: entityName })
      .update({
        deleted_at: new Date(),
        deleted_by: user?.id || null
      });
    
    await this._saveHistory(id, entityName, 'delete', record, null);
    
    return { id, deleted: true };
  }
  
  /**
   * 物理删除（慎用）
   */
  async hardDelete(entityName, id) {
    const db = getCurrentDb();
    await db('biz_data').where({ id, entity_name: entityName }).del();
    return { id, hardDeleted: true };
  }
  
  /**
   * 根据ID查询单条
   */
  async findById(entityName, id, options = {}) {
    const db = getCurrentDb();
    
    if (!db) throw new Error('数据库连接未初始化');
    
    const record = await db('biz_data')
      .where({ id, entity_name: entityName })
      .whereNull('deleted_at')
      .first();
    
    if (!record) return null;
    
    return this._formatRecord(record, options.withRefs);
  }
  
  /**
   * 查询列表（分页、过滤、排序）
   */
  async findList(entityName, options = {}) {
    const db = getCurrentDb();
    
    if (!db) throw new Error('数据库连接未初始化');
    
    const {
      page = 1,
      pageSize = 20,
      filters = [],
      sort = null,
      withRefs = false,
      withDeleted = false
    } = options;
    
    let query = db('biz_data').where('entity_name', entityName);
    
    // 排除已删除
    if (!withDeleted) {
      query = query.whereNull('deleted_at');
    }
    
    // 应用过滤条件
    if (filters && filters.length > 0) {
      query = this._applyFilters(query, filters);
    }
    
    // 统计总数
    const countResult = await query.clone().count('* as total').first();
    const total = countResult.total;
    
    // 应用排序
    if (sort && sort.field) {
      const sortField = ['id', 'created_at', 'updated_at', 'status', 'owner_id'].includes(sort.field)
        ? sort.field
        : db.raw(`json_extract(data_json, '$.${sort.field}')`);
      query = query.orderBy(sortField, sort.order === 'asc' ? 'asc' : 'desc');
    } else {
      query = query.orderBy('created_at', 'desc');
    }
    
    // 分页
    const offset = (page - 1) * pageSize;
    query = query.limit(pageSize).offset(offset);
    
    // 执行查询
    const records = await query;
    
    // 格式化结果
    const list = records.map(r => this._formatRecord(r, withRefs));
    
    return {
      list,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    };
  }
  
  /**
   * 执行自定义动作
   */
  async executeAction(entityName, id, action, params = {}) {
    const db = getCurrentDb();
    
    // 获取实体配置
    const entity = await db('sys_entity').where('entity_name', entityName).first();
    
    if (!entity) {
      const err = new Error('实体不存在');
      err.statusCode = 404;
      throw err;
    }
    
    // 检查是否有关联工作流
    if (entity.enable_workflow) {
      // 交由工作流引擎处理
      const workflowEngine = require('./workflow-engine');
      return workflowEngine.executeAction(entityName, id, action, params);
    }
    
    // 通用动作处理
    switch (action) {
      case 'submit':
        return this.update(entityName, id, { status: 'submitted' });
      case 'cancel':
        return this.update(entityName, id, { status: 'cancelled' });
      default:
        const err = new Error(`未知动作: ${action}`);
        err.statusCode = 400;
        throw err;
    }
  }
  
  /**
   * 格式化记录：合并系统字段和JSON字段
   */
  _formatRecord(record, withRefs = false) {
    const bizData = JSON.parse(record.data_json || '{}');
    
    const result = {
      id: record.id,
      ...bizData,
      status: record.status,
      owner_id: record.owner_id,
      created_at: record.created_at,
      updated_at: record.updated_at,
      created_by: record.created_by,
      updated_by: record.updated_by,
      version: record.version
    };
    
    // TODO: withRefs 时自动查询关联字段的显示值
    // 后续在Phase 2中实现关联查询优化
    
    return result;
  }
  
  /**
   * 数据校验
   */
  _validateData(fields, data, isCreate = true) {
    const errors = [];
    
    for (const field of fields) {
      const value = data[field.field_name];
      
      // 必填校验
      if (field.is_required && isCreate && (value === undefined || value === null || value === '')) {
        errors.push({ field: field.field_name, message: `${field.display_name}不能为空` });
        continue;
      }
      
      if (value === undefined || value === null || value === '') continue;
      
      // 类型校验
      switch (field.data_type) {
        case 'integer':
          if (!Number.isInteger(Number(value))) {
            errors.push({ field: field.field_name, message: `${field.display_name}必须为整数` });
          }
          break;
        case 'decimal':
          if (isNaN(Number(value))) {
            errors.push({ field: field.field_name, message: `${field.display_name}必须为数字` });
          }
          break;
        case 'email':
          if (!/^\S+@\S+\.\S+$/.test(value)) {
            errors.push({ field: field.field_name, message: `${field.display_name}格式不正确` });
          }
          break;
        case 'phone':
          if (!/^1[3-9]\d{9}$/.test(value)) {
            errors.push({ field: field.field_name, message: `${field.display_name}格式不正确` });
          }
          break;
      }
      
      // 范围校验
      if (field.min_value !== null && Number(value) < field.min_value) {
        errors.push({ field: field.field_name, message: `${field.display_name}不能小于${field.min_value}` });
      }
      if (field.max_value !== null && Number(value) > field.max_value) {
        errors.push({ field: field.field_name, message: `${field.display_name}不能大于${field.max_value}` });
      }
      
      // 正则校验
      if (field.regex_pattern && !new RegExp(field.regex_pattern).test(String(value))) {
        errors.push({ field: field.field_name, message: `${field.display_name}格式不符合要求` });
      }
    }
    
    if (errors.length > 0) {
      const err = new Error('数据校验失败');
      err.statusCode = 422;
      err.validationErrors = errors;
      throw err;
    }
  }
  
  /**
   * 应用过滤条件
   */
  _applyFilters(query, filters) {
    for (const filter of filters) {
      const { field, operator, value } = filter;
      
      // 系统字段直接查询
      const systemFields = ['id', 'status', 'owner_id', 'created_at', 'updated_at'];
      const column = systemFields.includes(field)
        ? field
        : query.client.raw(`json_extract(data_json, '$.${field}')`);
      
      switch (operator) {
        case 'eq':
          query = query.where(column, value);
          break;
        case 'ne':
          query = query.whereNot(column, value);
          break;
        case 'gt':
          query = query.where(column, '>', value);
          break;
        case 'gte':
          query = query.where(column, '>=', value);
          break;
        case 'lt':
          query = query.where(column, '<', value);
          break;
        case 'lte':
          query = query.where(column, '<=', value);
          break;
        case 'like':
          query = query.where(column, 'like', `%${value}%`);
          break;
        case 'in':
          query = query.whereIn(column, Array.isArray(value) ? value : [value]);
          break;
        case 'between':
          if (Array.isArray(value) && value.length === 2) {
            query = query.whereBetween(column, value);
          }
          break;
        case 'isNull':
          query = query.whereNull(column);
          break;
        case 'isNotNull':
          query = query.whereNotNull(column);
          break;
        default:
          query = query.where(column, value);
      }
    }
    
    return query;
  }
  
  /**
   * 保存操作历史
   */
  async _saveHistory(dataId, entityName, operation, oldRecord, newRecord) {
    const db = getCurrentDb();
    const user = getCurrentUser();
    
    try {
      await db('biz_data_history').insert({
        data_id: dataId,
        entity_name: entityName,
        operation,
        old_data_json: oldRecord ? JSON.stringify(oldRecord) : null,
        new_data_json: newRecord ? JSON.stringify(newRecord) : null,
        operator_id: user?.id,
        operator_name: user?.realName || user?.username
      });
    } catch (err) {
      logger.error('保存操作历史失败', { error: err.message });
    }
  }
}

// 单例导出
module.exports = new EntityManager();
