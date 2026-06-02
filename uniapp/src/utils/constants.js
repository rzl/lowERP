// API基础地址
export const API_BASE_URL = 'http://localhost:3108';

// 默认租户编码
export const DEFAULT_TENANT_CODE = 'default';

// 本地存储键
export const STORAGE_KEYS = {
  TOKEN: 'lowerp_token',
  REFRESH_TOKEN: 'lowerp_refresh_token',
  USER_INFO: 'lowerp_user_info',
  TENANT_CODE: 'lowerp_tenant_code'
};

// 字段类型到UI组件的映射
export const FIELD_TYPE_MAP = {
  string: 'input',
  text: 'textarea',
  integer: 'number',
  decimal: 'number',
  boolean: 'switch',
  date: 'date',
  datetime: 'datetime',
  enum: 'select',
  multi_enum: 'checkbox',
  reference: 'picker',
  multi_reference: 'multi-picker',
  file: 'file',
  image: 'image',
  json: 'textarea',
  barcode: 'input',
  rich_text: 'textarea',
  phone: 'input',
  email: 'input',
  password: 'input'
};

// 状态颜色
export const STATUS_COLORS = {
  active: '#18bc37',
  inactive: '#999',
  pending: '#f3a73f',
  approved: '#2979ff',
  rejected: '#e43d33',
  draft: '#999',
  completed: '#18bc37',
  cancelled: '#999'
};
