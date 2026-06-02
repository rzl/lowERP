import { api } from './request';

export const entityApi = {
  getList(entityName, params = {}) {
    return api.get(`/api/entity/${entityName}`, params);
  },
  
  getById(entityName, id) {
    return api.get(`/api/entity/${entityName}/${id}`);
  },
  
  create(entityName, data) {
    return api.post(`/api/entity/${entityName}`, data);
  },
  
  update(entityName, id, data) {
    return api.patch(`/api/entity/${entityName}/${id}`, data);
  },
  
  delete(entityName, id) {
    return api.delete(`/api/entity/${entityName}/${id}`);
  },
  
  batchDelete(entityName, ids) {
    return api.post(`/api/entity/${entityName}/batch`, { action: 'delete', ids });
  },
  
  executeAction(entityName, id, action, params = {}) {
    return api.post(`/api/entity/${entityName}/${id}/action`, { action, params });
  }
};
