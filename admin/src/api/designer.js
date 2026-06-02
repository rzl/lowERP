import { get, post, put, del } from './request';

// ========== 实体设计器 ==========
export function getEntities() {
  return get('/api/admin/designer/entities');
}

export function getEntity(name) {
  return get(`/api/admin/designer/entities/${name}`);
}

export function createEntity(data) {
  return post('/api/admin/designer/entities', data);
}

export function updateEntity(name, data) {
  return put(`/api/admin/designer/entities/${name}`, data);
}

export function deleteEntity(name) {
  return del(`/api/admin/designer/entities/${name}`);
}

export function publishEntity(name) {
  return post(`/api/admin/designer/entities/${name}/publish`);
}

// 字段管理
export function addField(entityName, data) {
  return post(`/api/admin/designer/entities/${entityName}/fields`, data);
}

export function updateField(entityName, fieldId, data) {
  return put(`/api/admin/designer/entities/${entityName}/fields/${fieldId}`, data);
}

export function deleteField(entityName, fieldId) {
  return del(`/api/admin/designer/entities/${entityName}/fields/${fieldId}`);
}

// ========== 页面设计器 ==========
export function getPages() {
  return get('/api/admin/designer/pages');
}

export function getPage(id) {
  return get(`/api/admin/designer/pages/${id}`);
}

export function createPage(data) {
  return post('/api/admin/designer/pages', data);
}

export function updatePage(id, data) {
  return put(`/api/admin/designer/pages/${id}`, data);
}

export function deletePage(id) {
  return del(`/api/admin/designer/pages/${id}`);
}

export function publishPage(id, options = {}) {
  return post(`/api/admin/designer/pages/${id}/publish`, options);
}

// ========== 工作流设计器 ==========
export function getWorkflows() {
  return get('/api/admin/designer/workflows');
}

export function getWorkflow(id) {
  return get(`/api/admin/designer/workflows/${id}`);
}

export function createWorkflow(data) {
  return post('/api/admin/designer/workflows', data);
}

export function updateWorkflow(id, data) {
  return put(`/api/admin/designer/workflows/${id}`, data);
}

export function deleteWorkflow(id) {
  return del(`/api/admin/designer/workflows/${id}`);
}

export function publishWorkflow(id) {
  return post(`/api/admin/designer/workflows/${id}/publish`);
}

// ========== 菜单管理 ==========
export function getMenus() {
  return get('/api/admin/designer/menus');
}

export function createMenu(data) {
  return post('/api/admin/designer/menus', data);
}

export function updateMenu(id, data) {
  return put(`/api/admin/designer/menus/${id}`, data);
}

export function deleteMenu(id) {
  return del(`/api/admin/designer/menus/${id}`);
}

// ========== 版本控制 ==========
export function createSnapshot(data) {
  return post('/api/admin/designer/snapshots', data);
}

export function getVersions(type, code) {
  return get(`/api/admin/designer/versions?type=${type}&code=${code}`);
}

export function getVersion(id) {
  return get(`/api/admin/designer/versions/${id}`);
}

export function rollbackVersion(id) {
  return post(`/api/admin/designer/versions/${id}/rollback`);
}

export function deleteVersion(id) {
  return del(`/api/admin/designer/versions/${id}`);
}
