import { request } from './request';

export function getTodoList(page = 1, pageSize = 10) {
  return request(`/api/workflow/todo?page=${page}&pageSize=${pageSize}`, { method: 'GET' });
}

export function getDoneList(page = 1, pageSize = 10) {
  return request(`/api/workflow/done?page=${page}&pageSize=${pageSize}`, { method: 'GET' });
}

export function transition(data) {
  return request('/api/workflow/transition', { method: 'POST', body: JSON.stringify(data) });
}
