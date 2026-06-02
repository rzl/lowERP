# 低代码ERP管理后台 - 后端API设计

## 1. API设计原则

1. **统一入口**：所有业务实体通过 `/api/entity/:entityName` 访问
2. **RESTful + RPC混合**：查询用REST，复杂动作用POST RPC风格
3. **版本控制**：URL前缀 `/api/v1/`
4. **统一响应**：固定结构 `{code, message, data, meta}`
5. **无状态**：JWT认证，服务端不保存Session

## 2. 认证相关API

### 2.1 用户登录

```
POST /api/auth/login
```

**请求体**：
```json
{
  "username": "admin",
  "password": "123456",
  "tenantCode": "demo001"       // 租户编码（SaaS登录需要）
}
```

**响应**：
```json
{
  "code": 200,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 7200,
    "user": {
      "id": 1,
      "username": "admin",
      "realName": "管理员",
      "avatar": "https://...",
      "roles": ["admin", "manager"]
    }
  }
}
```

### 2.2 刷新Token

```
POST /api/auth/refresh
```

**请求头**：`Authorization: Bearer <refreshToken>`

### 2.3 获取当前用户信息

```
GET /api/auth/me
```

### 2.4 修改密码

```
POST /api/auth/change-password
```

**请求体**：
```json
{
  "oldPassword": "123456",
  "newPassword": "abcdef"
}
```

### 2.5 退出登录

```
POST /api/auth/logout
```

## 3. 通用实体CRUD API

所有业务实体共享以下API，通过 `entityName` 参数区分。

### 3.1 查询列表

```
GET /api/entity/:entityName
```

**查询参数**：
```
?page=1&pageSize=20
&filters=[{"field":"status","operator":"eq","value":"pending"}]
&sortField=created_at&sortOrder=desc
&withRefs=true        # 是否展开关联字段显示值
&withDeleted=false    # 是否包含已删除
```

**响应**：
```json
{
  "code": 200,
  "data": {
    "list": [
      {
        "id": 100,
        "order_no": "PO20240001",
        "supplier_id": 5,
        "supplier_id__display": "深圳科技有限公司",
        "total_amount": 15800,
        "status": "pending",
        "created_at": "2024-01-15T10:30:00Z",
        "created_by": 1,
        "created_by__display": "管理员"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 156,
      "totalPages": 8
    }
  }
}
```

### 3.2 查询单条

```
GET /api/entity/:entityName/:id
```

**查询参数**：
```
?withRefs=true
```

### 3.3 创建记录

```
POST /api/entity/:entityName
```

**请求体**：
```json
{
  "order_no": "PO20240002",
  "supplier_id": 5,
  "total_amount": 20000,
  "items": [
    { "product_id": 1, "qty": 100, "price": 200 }
  ]
}
```

**响应**：
```json
{
  "code": 200,
  "message": "创建成功",
  "data": {
    "id": 101,
    "order_no": "PO20240002",
    ...
  }
}
```

### 3.4 更新记录

```
PUT /api/entity/:entityName/:id        # 全量更新
PATCH /api/entity/:entityName/:id      # 部分更新（推荐）
```

**请求体**（PATCH）：
```json
{
  "status": "approved",
  "remark": "已通过审核"
}
```

### 3.5 删除记录

```
DELETE /api/entity/:entityName/:id
```

**说明**：软删除，设置 `deleted_at` 字段。

### 3.6 批量操作

```
POST /api/entity/:entityName/batch
```

**请求体**：
```json
{
  "action": "delete",         // delete / update / export
  "ids": [101, 102, 103],
  "data": {                    // action=update时有效
    "status": "cancelled"
  }
}
```

### 3.7 执行自定义动作

```
POST /api/entity/:entityName/:id/action
```

**请求体**：
```json
{
  "action": "submit",         # 提交审核
  "params": {
    "comment": "请尽快审批"
  }
}
```

**常见动作**：

| 动作 | 说明 | 适用场景 |
|------|------|----------|
| submit | 提交 | 草稿 → 待审批 |
| approve | 通过 | 审批节点 → 下一节点 |
| reject | 驳回 | 审批节点 → 驳回 |
| cancel | 取消 | 终止流程 |
| print | 打印 | 生成打印单 |
| copy | 复制 | 复制创建新记录 |

## 4. 元数据API

### 4.1 获取所有实体

```
GET /api/metadata/entities
```

**响应**：
```json
{
  "code": 200,
  "data": [
    { "entity_name": "product", "display_name": "商品", "icon": "goods" },
    { "entity_name": "purchase_order", "display_name": "采购订单", "icon": "order" }
  ]
}
```

### 4.2 获取实体详情（含字段）

```
GET /api/metadata/entity/:entityName
```

**响应**：
```json
{
  "code": 200,
  "data": {
    "entity_name": "purchase_order",
    "display_name": "采购订单",
    "description": "...",
    "enable_workflow": true,
    "fields": [
      {
        "field_name": "order_no",
        "display_name": "订单编号",
        "data_type": "string",
        "is_required": true,
        "is_list_visible": true,
        "is_searchable": true,
        "form_col_span": 12
      },
      {
        "field_name": "supplier_id",
        "display_name": "供应商",
        "data_type": "reference",
        "ref_entity": "supplier",
        "ref_display": "name",
        "is_required": true
      }
    ]
  }
}
```

### 4.3 获取页面配置

```
GET /api/metadata/page/:pageCode
```

### 4.4 获取菜单树

```
GET /api/metadata/menu
```

**响应**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 1,
      "menu_name": "采购管理",
      "menu_code": "purchase",
      "icon": "cart",
      "children": [
        { "id": 11, "menu_name": "采购订单", "menu_code": "purchase_order", "page_code": "purchase_order_list" },
        { "id": 12, "menu_name": "采购入库", "menu_code": "purchase_in", "page_code": "purchase_in_list" }
      ]
    }
  ]
}
```

### 4.5 刷新元数据缓存

```
POST /api/metadata/refresh
```

**权限**：仅管理员

## 5. 流程API

### 5.1 获取流程定义

```
GET /api/workflow/:workflowCode
```

### 5.2 启动流程

```
POST /api/workflow/start
```

**请求体**：
```json
{
  "workflowCode": "purchase_approval",
  "entityName": "purchase_order",
  "recordId": 101
}
```

### 5.3 执行流程动作

```
POST /api/workflow/transition
```

**请求体**：
```json
{
  "instanceId": 50,
  "action": "approve",
  "comment": "同意采购",
  "params": {}
}
```

### 5.4 获取流程实例状态

```
GET /api/workflow/instance/:instanceId
```

### 5.5 获取待办列表

```
GET /api/workflow/todo
```

**查询参数**：
```
?page=1&pageSize=20
```

**响应**：
```json
{
  "code": 200,
  "data": {
    "list": [
      {
        "task_id": 200,
        "instance_id": 50,
        "workflow_name": "采购审批",
        "node_name": "经理审批",
        "entity_name": "purchase_order",
        "record_id": 101,
        "record_summary": "PO20240002 - 深圳科技有限公司 - ¥20,000",
        "starter_name": "张三",
        "started_at": "2024-01-15T10:30:00Z"
      }
    ]
  }
}
```

### 5.6 获取已办列表

```
GET /api/workflow/done
```

### 5.7 获取流程历史

```
GET /api/workflow/instance/:instanceId/history
```

## 6. 报表API

### 6.1 获取报表定义列表

```
GET /api/report
```

### 6.2 获取报表定义详情

```
GET /api/report/:reportId
```

### 6.3 执行报表

```
POST /api/report/:reportId/run
```

**请求体**（参数替换）：
```json
{
  "startDate": "2024-01-01",
  "endDate": "2024-01-31",
  "groupBy": "customer_id"
}
```

**响应**：
```json
{
  "code": 200,
  "data": {
    "columns": [
      { "field": "customer_id", "title": "客户" },
      { "field": "total_amount", "title": "金额", "format": "currency" },
      { "field": "order_count", "title": "单数" }
    ],
    "rows": [
      { "customer_id": 1, "customer_id__display": "客户A", "total_amount": 50000, "order_count": 10 },
      { "customer_id": 2, "customer_id__display": "客户B", "total_amount": 30000, "order_count": 5 }
    ],
    "summary": {
      "total_amount": 80000,
      "order_count": 15
    },
    "charts": [
      {
        "type": "pie",
        "data": [
          { "name": "客户A", "value": 50000 },
          { "name": "客户B", "value": 30000 }
        ]
      }
    ]
  }
}
```

### 6.4 导出报表

```
GET /api/report/:reportId/export?format=xlsx&startDate=2024-01-01&endDate=2024-01-31
```

## 7. 文件API

### 7.1 上传文件

```
POST /api/file/upload
```

**Content-Type**: `multipart/form-data`

**请求参数**：
```
file: [二进制文件]
entityName: purchase_order       # 关联实体（可选）
recordId: 101                    # 关联记录ID（可选）
field: attachment                # 关联字段（可选）
```

**响应**：
```json
{
  "code": 200,
  "data": {
    "fileId": 50,
    "fileName": "合同.pdf",
    "fileUrl": "/api/file/50",
    "fileSize": 102400
  }
}
```

### 7.2 下载文件

```
GET /api/file/:fileId
```

### 7.3 删除文件

```
DELETE /api/file/:fileId
```

## 8. 脚本API

### 8.1 测试执行脚本

```
POST /api/script/test
```

**请求体**：
```json
{
  "script": "return data.price * data.qty;",
  "context": {
    "data": { "price": 100, "qty": 5 }
  }
}
```

**响应**：
```json
{
  "code": 200,
  "data": {
    "result": 500,
    "executionTime": 12,
    "logs": []
  }
}
```

### 8.2 获取脚本列表

```
GET /api/script
```

## 9. 平台管理API（超管）

以下API仅平台超级管理员可访问，操作 `platform.db`。

### 9.1 租户管理

```
GET    /api/admin/tenant              # 租户列表
POST   /api/admin/tenant              # 创建租户
GET    /api/admin/tenant/:id          # 租户详情
PUT    /api/admin/tenant/:id          # 更新租户
DELETE /api/admin/tenant/:id          # 停用租户
POST   /api/admin/tenant/:id/backup   # 手动备份
```

**创建租户请求体**：
```json
{
  "tenantName": "演示公司",
  "tenantCode": "demo001",
  "packageType": "standard",
  "expireDate": "2025-12-31",
  "adminEmail": "admin@demo.com",
  "adminPhone": "13800138000",
  "adminPassword": "123456"
}
```

### 9.2 平台日志

```
GET /api/admin/log
```

## 10. 错误码设计

| 错误码 | 说明 | HTTP状态码 |
|--------|------|-----------|
| 200 | 成功 | 200 |
| 400 | 请求参数错误 | 400 |
| 401 | 未登录或Token过期 | 401 |
| 403 | 无权限 | 403 |
| 404 | 记录不存在 | 404 |
| 409 | 数据冲突（如唯一性校验失败） | 409 |
| 422 | 业务校验失败 | 422 |
| 429 | 请求过于频繁 | 429 |
| 500 | 服务器内部错误 | 500 |

**错误响应示例**：
```json
{
  "code": 422,
  "message": "数据校验失败",
  "data": {
    "errors": [
      { "field": "order_no", "message": "订单编号不能为空" },
      { "field": "total_amount", "message": "金额不能小于0" }
    ]
  }
}
```

## 11. API安全机制

### 11.1 请求头规范

每个请求必须携带：

```
Authorization: Bearer <JWT_TOKEN>
X-Tenant-ID: demo001          # 或从域名解析
Content-Type: application/json
```

### 11.2 签名机制（可选，高安全场景）

敏感接口可增加请求签名：

```
X-Timestamp: 1705312200
X-Nonce: random_string
X-Signature: HMAC_SHA256(method + url + body + timestamp + nonce, SECRET)
```

### 11.3 限流策略

```javascript
// 使用 express-rate-limit
const rateLimit = require('express-rate-limit');

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15分钟
  max: 1000,                  // 每IP最多1000次
  message: { code: 429, message: '请求过于频繁，请稍后重试' }
});

app.use('/api/', apiLimiter);
```

## 12. API实现示例

### 12.1 通用实体路由

```javascript
// server/routes/entity.js
const express = require('express');
const router = express.Router();
const entityManager = require('../core/entity-manager');
const { authenticate, authorize } = require('../middleware/auth');

// 所有路由需要认证
router.use(authenticate);

// 列表查询
router.get('/:entityName', async (req, res, next) => {
  try {
    const { entityName } = req.params;
    const { page = 1, pageSize = 20, filters, sortField, sortOrder, withRefs } = req.query;
    
    // 权限校验
    await authorize(req.user, `${entityName}:read`);
    
    const result = await entityManager.findList(entityName, {
      page: Number(page),
      pageSize: Number(pageSize),
      filters: filters ? JSON.parse(filters) : [],
      sort: sortField ? { field: sortField, order: sortOrder || 'desc' } : null,
      withRefs: withRefs === 'true'
    });
    
    res.json({ code: 200, data: result });
  } catch (err) {
    next(err);
  }
});

// 单条查询
router.get('/:entityName/:id', async (req, res, next) => {
  try {
    const { entityName, id } = req.params;
    await authorize(req.user, `${entityName}:read`);
    
    const record = await entityManager.findById(entityName, Number(id), {
      withRefs: req.query.withRefs === 'true'
    });
    
    if (!record) {
      return res.status(404).json({ code: 404, message: '记录不存在' });
    }
    
    res.json({ code: 200, data: record });
  } catch (err) {
    next(err);
  }
});

// 创建
router.post('/:entityName', async (req, res, next) => {
  try {
    const { entityName } = req.params;
    await authorize(req.user, `${entityName}:create`);
    
    const record = await entityManager.create(entityName, req.body);
    res.json({ code: 200, message: '创建成功', data: record });
  } catch (err) {
    next(err);
  }
});

// 更新
router.patch('/:entityName/:id', async (req, res, next) => {
  try {
    const { entityName, id } = req.params;
    await authorize(req.user, `${entityName}:update`);
    
    const record = await entityManager.update(entityName, Number(id), req.body);
    res.json({ code: 200, message: '更新成功', data: record });
  } catch (err) {
    next(err);
  }
});

// 删除
router.delete('/:entityName/:id', async (req, res, next) => {
  try {
    const { entityName, id } = req.params;
    await authorize(req.user, `${entityName}:delete`);
    
    await entityManager.delete(entityName, Number(id));
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    next(err);
  }
});

// 自定义动作
router.post('/:entityName/:id/action', async (req, res, next) => {
  try {
    const { entityName, id } = req.params;
    const { action, params } = req.body;
    
    await authorize(req.user, `${entityName}:${action}`);
    
    const result = await entityManager.executeAction(entityName, Number(id), action, params);
    res.json({ code: 200, message: '操作成功', data: result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
```

---

> 上一篇：[03-低代码引擎设计.md](03-低代码引擎设计.md)  
> 下一篇：[05-前端架构设计.md](05-前端架构设计.md)
