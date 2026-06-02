/**
 * 统一API响应格式
 */

function success(data = null, message = 'success') {
  return {
    code: 200,
    message,
    data
  };
}

function successWithMeta(data, meta, message = 'success') {
  return {
    code: 200,
    message,
    data,
    meta
  };
}

function error(message = '操作失败', code = 500, data = null) {
  return {
    code,
    message,
    data
  };
}

function validationError(errors) {
  return {
    code: 422,
    message: '数据校验失败',
    data: { errors }
  };
}

function notFound(message = '记录不存在') {
  return {
    code: 404,
    message,
    data: null
  };
}

function unauthorized(message = '未登录或Token已过期') {
  return {
    code: 401,
    message,
    data: null
  };
}

function forbidden(message = '无权访问该资源') {
  return {
    code: 403,
    message,
    data: null
  };
}

module.exports = {
  success,
  successWithMeta,
  error,
  validationError,
  notFound,
  unauthorized,
  forbidden
};
