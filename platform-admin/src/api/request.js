const BASE_URL = '';

function getToken() {
  return localStorage.getItem('platform_token') || '';
}

export async function request(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${getToken()}`,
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
