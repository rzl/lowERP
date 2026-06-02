import { api } from './request';

export const metadataApi = {
  getEntities() {
    return api.get('/api/metadata/entities');
  },
  
  getEntity(entityName) {
    return api.get(`/api/metadata/entity/${entityName}`);
  },
  
  getPage(pageCode) {
    return api.get(`/api/metadata/page/${pageCode}`);
  },
  
  getMenus() {
    return api.get('/api/metadata/menu');
  },
  
  refreshCache() {
    return api.post('/api/metadata/refresh');
  }
};
