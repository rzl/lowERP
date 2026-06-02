const { getTenantDb } = require('./db');
const logger = require('../utils/logger');

/**
 * 元数据缓存
 * 每个租户的实体/字段/页面/流程/脚本配置缓存在内存中
 */
class MetadataCache {
  constructor() {
    this.cache = new Map(); // tenantCode -> metadata
  }
  
  /**
   * 加载指定租户的元数据
   */
  async loadTenantMetadata(tenantCode) {
    try {
      const db = getTenantDb(tenantCode);
      
      const [entities, fields, pages, menus, workflows, scripts] = await Promise.all([
        db('sys_entity').select('*'),
        db('sys_field').select('*').orderBy('sort_order', 'asc'),
        db('sys_page').select('*'),
        db('sys_menu').select('*').orderBy('sort_order', 'asc'),
        db('sys_workflow').where('is_enabled', true).select('*'),
        db('sys_script').where('is_enabled', true).select('*')
      ]);
      
      // 构建实体-字段映射
      const entityMap = new Map();
      entities.forEach(entity => {
        entityMap.set(entity.entity_name, {
          ...entity,
          fields: []
        });
      });
      
      fields.forEach(field => {
        if (entityMap.has(field.entity_name)) {
          entityMap.get(field.entity_name).fields.push(field);
        }
      });
      
      const metadata = {
        entities: entityMap,
        pages: new Map(pages.map(p => [p.page_code, p])),
        menus: menus,
        workflows: new Map(workflows.map(w => [w.workflow_code, w])),
        scripts: new Map(scripts.map(s => [s.script_code, s])),
        loadedAt: Date.now()
      };
      
      this.cache.set(tenantCode, metadata);
      logger.info(`元数据缓存加载完成`, { tenantCode, entities: entities.length, fields: fields.length });
      
      return metadata;
    } catch (err) {
      logger.error(`加载元数据缓存失败`, { tenantCode, error: err.message });
      throw err;
    }
  }
  
  /**
   * 获取缓存的实体定义
   */
  getEntity(tenantCode, entityName) {
    return this.cache.get(tenantCode)?.entities.get(entityName) || null;
  }
  
  /**
   * 获取缓存的实体字段列表
   */
  getEntityFields(tenantCode, entityName) {
    return this.cache.get(tenantCode)?.entities.get(entityName)?.fields || [];
  }
  
  /**
   * 获取缓存的页面定义
   */
  getPage(tenantCode, pageCode) {
    return this.cache.get(tenantCode)?.pages.get(pageCode) || null;
  }
  
  /**
   * 获取缓存的菜单
   */
  getMenus(tenantCode) {
    return this.cache.get(tenantCode)?.menus || [];
  }
  
  /**
   * 获取缓存的流程定义
   */
  getWorkflow(tenantCode, workflowCode) {
    return this.cache.get(tenantCode)?.workflows.get(workflowCode) || null;
  }
  
  /**
   * 获取缓存的脚本
   */
  getScript(tenantCode, scriptCode) {
    return this.cache.get(tenantCode)?.scripts.get(scriptCode) || null;
  }
  
  /**
   * 获取实体的脚本列表（按触发时机）
   */
  getEntityScripts(tenantCode, entityName, eventTrigger) {
    const scripts = this.cache.get(tenantCode)?.scripts;
    if (!scripts) return [];
    
    return Array.from(scripts.values()).filter(s => 
      s.entity_name === entityName && s.event_trigger === eventTrigger
    );
  }
  
  /**
   * 清除指定租户的缓存
   */
  invalidate(tenantCode) {
    this.cache.delete(tenantCode);
    logger.info(`元数据缓存已清除`, { tenantCode });
  }
  
  /**
   * 清除所有缓存
   */
  invalidateAll() {
    this.cache.clear();
    logger.info('所有元数据缓存已清除');
  }
  
  /**
   * 检查缓存是否存在且未过期
   */
  isValid(tenantCode, maxAge = 3600000) { // 默认1小时
    const metadata = this.cache.get(tenantCode);
    if (!metadata) return false;
    return (Date.now() - metadata.loadedAt) < maxAge;
  }
}

module.exports = new MetadataCache();
