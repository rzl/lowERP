import { api } from './request';

export const authApi = {
  login(data) {
    return api.post('/api/auth/login', data);
  },
  
  refreshToken() {
    return api.post('/api/auth/refresh');
  },
  
  getMe() {
    return api.get('/api/auth/me');
  },
  
  changePassword(data) {
    return api.post('/api/auth/change-password', data);
  },
  
  logout() {
    return api.post('/api/auth/logout');
  }
};
