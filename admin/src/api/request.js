/**
 * Admin API Request wrapper
 */
const BASE_URL = '';

function getToken() {
  return localStorage.getItem('token') || '';
}

function getTenantCode() {
  return localStorage.getItem('tenantCode') || 'default';
}

export async function request(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${getToken()}`,
    'X-Tenant-Code': getTenantCode(),
    ...options.headers
  };

  const res = await fetch(BASE_URL + url, {
    ...options,
    headers
  });

  const data = await res.json();
  if (!res.ok || data.code !== 200) {
    const err = new Error(data.message || '请求失败');
    err.code = data.code;
    err.data = data.data;
    throw err;
  }
  return data.data;
}

export const get = (url) => request(url, { method: 'GET' });
export const post = (url, body) => request(url, { method: 'POST', body: JSON.stringify(body) });
export const put = (url, body) => request(url, { method: 'PUT', body: JSON.stringify(body) });
export const del = (url) => request(url, { method: 'DELETE' });
