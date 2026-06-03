import { request } from './request';

export function getTenantList(page = 1, pageSize = 20) {
  return request(`/api/admin/tenant?page=${page}&pageSize=${pageSize}`, { method: 'GET' });
}

export function createTenant(data) {
  return request('/api/admin/tenant', { method: 'POST', body: JSON.stringify(data) });
}

export function updateTenant(id, data) {
  return request(`/api/admin/tenant/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export function backupTenant(id) {
  return request(`/api/admin/tenant/${id}/backup`, { method: 'POST' });
}
