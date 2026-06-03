# lowERP - AI Agent 项目指南

> 本文件面向 AI 编程助手。若你从未接触过本项目，阅读本文后应能快速定位关键代码、理解架构约束并安全地进行修改。

---

## 1. 项目概述

**lowERP** 是一个面向中小企业的**低代码 SaaS ERP 管理平台**。

- **核心定位**：不是传统硬编码 ERP，而是一个可配置的业务平台。80% 业务需求通过配置完成，20% 通过脚本扩展。
- **当前阶段**：Phase 1（平台核心）和 Phase 2（进销存+财务业务模块）已完成；Phase 3（多端适配与设计器）和 Phase 4（完善与部署）尚未开始。
- **主要语言**：项目内所有代码注释、文档、变量命名、API 响应均使用**中文**。

### 1.1 代码仓库结构

```
lowERP/
├── server/                 # 后端服务（Node.js + Express）
├── admin/                  # PC 管理后台（Vue3 + Element Plus）
├── uniapp/                 # 业务端跨端应用（uni-app，支持 H5 + 微信小程序）
├── docs/                   # 7 份完整设计文档（Markdown）
├── development-progress/   # 开发进度跟踪与中断恢复上下文
└── AGENTS.md               # 本文件
```

---

## 2. 技术栈

| 层级 | 技术 | 版本/说明 |
|------|------|-----------|
| 运行时 | Node.js | >= 18.0.0 |
| Web 框架 | Express | 4.18.2 |
| ORM / Query Builder | Knex.js | 3.1.0 |
| 数据库 | SQLite3 | 5.1.6，文件级多租户隔离 |
| 认证 | JWT (jsonwebtoken) | 9.0.2 |
| 密码加密 | bcryptjs | 2.4.3 |
| 参数校验 | Joi | 17.11.0 |
| 日志 | winston | 3.11.0 |
| 请求上下文 | cls-hooked | 4.2.2（替代 AsyncLocalStorage） |
| 脚本沙箱 | vm2 (依赖中) / new Function (当前实际使用) | 见已知问题 |
| 文件上传 | multer | 1.4.5-lts.1 |
| PC 业务管理后台 | Vue3 + Element Plus + Pinia + Vue Router + Vite | 端口 5180 |
| PC 平台管理后台 | Vue3 + Element Plus + Pinia + Vue Router + Vite | 端口 5181 |
| 跨端业务端 | uni-app (Vue3 + Vite) + Pinia | 端口 5173 (H5) |

---

## 3. 启动与构建命令

### 3.1 后端（`server/`）

```bash
cd server
npm install

# 开发（nodemon 热重启）
npm run dev

# 生产启动
npm start

# 数据库迁移
npm run migrate:platform   # 平台库迁移
npm run migrate:tenant     # 租户库迁移（模板）

# 种子数据
npm run seed
```

- 后端默认端口：`3108`
- 首次启动 `app.js` 会自动检查平台库并执行迁移，若不存在默认租户则自动创建。

### 3.2 PC 管理后台（`admin/`）

```bash
cd admin
npm install
npm run dev      # 端口 5180，代理 /api -> localhost:3108
npm run build    # 生产构建
npm run preview  # 预览构建产物
```

### 3.3 uni-app 业务端（`uniapp/`）

```bash
cd uniapp
npm install

npm run dev:h5          # H5 开发，端口 5173，代理 /api -> localhost:3108
npm run dev:mp-weixin   # 微信小程序开发
npm run build:h5        # H5 生产构建
npm run build:mp-weixin # 微信小程序生产构建
```

### 3.4 快速启动全部服务

```bash
# 终端 1
cd server && npm run dev

# 终端 2
cd admin && npm run dev

# 终端 3
cd platform-admin && npm run dev

# 终端 4
cd uniapp && npm run dev:h5
```

---

## 4. 架构核心

### 4.1 多租户：独立 SQLite 数据库文件

每个租户拥有独立的 `.db` 文件，平台数据库单独管理租户元信息。

```
data/
├── platform/
│   └── platform.db          # 平台库：租户信息、套餐、平台配置
└── tenants/
    └── {tenantCode}/
        ├── erp.db           # 租户业务数据库
        └── files/           # 租户文件存储
```

- **租户识别**：优先从请求头 `X-Tenant-Code` 获取，次之子域名解析（如 `demo001.erp.com`），开发环境默认值为 `default`。
- **连接缓存**：`server/core/db.js` 按 `tenantCode` 缓存 Knex 连接实例，避免频繁开关文件。
- **请求上下文**：使用 `cls-hooked`（`server/core/context.js`）在请求级上下文中保存 `tenantId`、`tenantCode`、`db`、`user`，业务代码中通过 `getCurrentDb()` / `getCurrentUser()` 获取，无需层层传参。

### 4.2 低代码引擎：元数据驱动

所有业务模块（商品、供应商、采购、销售、库存、财务等）均通过元数据配置生成，没有硬编码业务表。

**核心元数据表**（在租户库中）：

| 表名 | 说明 |
|------|------|
| `sys_entity` | 实体定义（相当于虚拟表） |
| `sys_field` | 字段定义（类型、校验、关联、显示规则） |
| `sys_page` | 页面定义 |
| `sys_form` | 表单布局 |
| `sys_report` | 报表定义 |
| `sys_workflow` | 流程定义 |
| `sys_script` | 业务脚本 |
| `sys_menu` | 菜单配置 |

**业务数据存储**：统一宽表 `biz_data` + JSON 字段 `data_json`。

```sql
biz_data:
  id, entity_name, status, owner_id,
  data_json,          -- 所有业务字段以 JSON 存储
  created_at, updated_at, created_by, updated_by,
  deleted_at, deleted_by, version
```

优点：动态字段不需要 `ALTER TABLE`。
缺点：JSON 字段的复杂查询和索引能力弱于原生列。

**引擎运行时**（`server/core/`）：

- `entity-manager.js` — 实体通用 CRUD、数据校验、过滤排序分页、软删除、操作历史
- `workflow-engine.js` — 轻量状态机审批流程（支持会签、条件分支）
- `metadata-cache.js` — 租户级元数据内存缓存（启动时加载，变更时热更新）
- `sequence.js` — 编码自动生成（按前缀+日期+序号规则）
- `context.js` — CLS-hooked 请求上下文封装
- `db.js` — 数据库连接池管理

### 4.3 通用 REST API

所有实体共用一套 CRUD 接口：

```
GET    /api/entity/:entityName              # 列表（分页、过滤、排序）
GET    /api/entity/:entityName/:id          # 单条详情
POST   /api/entity/:entityName              # 创建
PUT    /api/entity/:entityName/:id          # 全量更新
PATCH  /api/entity/:entityName/:id          # 部分更新
DELETE /api/entity/:entityName/:id          # 软删除
POST   /api/entity/:entityName/batch        # 批量操作（delete / update）
POST   /api/entity/:entityName/:id/action   # 自定义动作（submit、cancel、审批...）
```

**元数据 API**：

```
GET /api/metadata/entities
GET /api/metadata/entity/:name
GET /api/metadata/page/:code
GET /api/metadata/menu
```

**其他 API**：

```
POST /api/auth/login
POST /api/auth/refresh
POST /api/workflow/submit
POST /api/workflow/approve
GET  /api/admin/tenant        # 平台级超管接口
GET  /api/health
```

**统一响应格式**：

```json
{
  "code": 200,
  "message": "success",
  "data": { ... },
  "meta": { "page": 1, "pageSize": 20, "total": 100 }
}
```

### 4.4 脚本引擎与业务触发

实体管理器在 `create` / `update` / `delete` 生命周期中插入脚本触发点：

| 触发时机 | 说明 |
|----------|------|
| `before_insert` | 插入前校验（如库存充足性检查） |
| `after_insert` | 插入后联动（如入库后自动增加库存台账） |
| `before_update` | 更新前校验 |
| `after_update` | 更新后联动（如确认收款后更新账户余额） |

脚本存储在 `sys_script` 表中，当前使用 `new Function(...)` 动态执行。脚本失败会阻止数据库操作（`after_insert` 失败会回滚已插入记录）。

**当前已实现的业务脚本示例**：
- `purchase_in_add_stock`：采购入库后自动增加库存台账
- `sale_out_deduct_stock`：销售出库后自动扣减库存台账
- `stock_out_validate`：出库前校验库存是否充足
- `receipt_update_balance`：收款确认后更新账户余额

---

## 5. 目录结构详解

### 5.1 后端（`server/`）

```
server/
├── app.js                      # Express 入口。自动初始化平台库、创建默认租户、挂载中间件与路由
├── config/
│   └── index.js                # 全局配置（从 .env 加载，含 JWT、数据库路径、上传限制、日志级别）
├── knexfile.js                 # Knex 配置（platform / tenant 两个环境）
├── core/                       # 低代码引擎核心
│   ├── context.js              # cls-hooked 请求上下文（getCurrentDb / getCurrentUser / runInContext）
│   ├── db.js                   # 数据库连接管理（平台库单例 + 租户库缓存 + 创建租户库）
│   ├── entity-manager.js       # 实体通用 CRUD、数据校验、过滤、软删除、历史记录
│   ├── workflow-engine.js      # 轻量审批流程引擎（状态机）
│   ├── metadata-cache.js       # 租户元数据内存缓存
│   └── sequence.js             # 自动编码生成器
├── middleware/
│   ├── tenant-resolver.js      # 租户识别（Header / 子域名 / 开发环境默认值）
│   ├── auth.js                 # JWT 认证、Token 生成、可选认证
│   ├── rbac.js                 # RBAC 权限校验（`${entityName}:read/create/update/delete`）
│   └── error-handler.js        # 全局错误处理（Joi / SQLite 约束 / 业务错误 / 500）
├── routes/
│   ├── index.js                # 路由总装
│   ├── auth.js                 # 登录、修改密码、用户信息
│   ├── entity.js               # 通用实体 CRUD 路由
│   ├── metadata.js             # 元数据查询路由
│   ├── workflow.js             # 流程相关路由
│   └── admin/tenant.js         # 平台级租户管理（超管）
├── models/                     # 预留目录，当前无活跃模型文件（Knex 直接操作）
│   ├── platform/
│   └── tenant/
├── migrations/
│   ├── platform/               # 平台库迁移（租户表、平台用户、平台日志）
│   └── tenant/                 # 租户库迁移（实体、页面、流程、脚本、用户角色、业务宽表等）
├── seeds/
│   ├── default-entities.js     # Phase 1 种子：商品、分类、供应商、客户、仓库等基础实体与字段
│   └── phase2-business-modules.js # Phase 2 种子：采购、销售、库存、财务等业务模块
├── utils/
│   ├── response.js             # 统一 API 响应格式封装（success / error / validationError / notFound / unauthorized / forbidden）
│   └── logger.js               # Winston 日志（控制台 + combined.log + error.log）
├── scripts/                    # 运维脚本（预留，当前为空）
└── tests/                      # 测试目录（当前为空，未引入测试框架）
```

### 5.2 PC 管理后台（`admin/`）

```
admin/src/
├── main.js                     # Vue3 入口：Pinia + Router + ElementPlus
├── App.vue
├── router/
│   └── index.js                # 路由：login / dashboard / designer/entity / designer/page / designer/workflow
├── views/
│   ├── login/                  # 登录页
│   ├── dashboard/              # 首页仪表盘
│   ├── entity-designer/        # 实体设计器（配置 sys_entity + sys_field）
│   ├── page-designer/          # 页面设计器
│   └── workflow-designer/      # 流程设计器
├── api/                        # HTTP 请求封装（预留目录，当前为空）
├── components/                 # 公共组件
├── store/                      # Pinia store（预留目录，当前为空）
└── style/                      # 全局样式
```

### 5.3 uni-app 业务端（`uniapp/`）

```
uniapp/src/
├── main.js                     # uni-app 入口（createSSRApp + Pinia）
├── App.vue
├── manifest.json               # uni-app 应用配置
├── pages.json                  # 页面路由注册
├── pages/
│   ├── login/                  # 登录
│   ├── index/                  # 首页
│   ├── entity-list/            # 通用实体列表页
│   ├── entity-form/            # 通用实体表单页（新增/编辑）
│   ├── entity-detail/          # 通用实体详情页
│   └── profile/                # 个人中心
├── api/
│   ├── request.js              # 基于 uni.request 的统一请求封装（自动带 Token 和 X-Tenant-Code）
│   ├── auth.js                 # 认证相关 API
│   ├── entity.js               # 实体 CRUD API
│   └── metadata.js             # 元数据 API
├── store/
│   ├── user.js                 # 用户状态
│   └── metadata.js             # 元数据缓存状态
├── components/                 # 公共组件
├── utils/
│   └── constants.js            # 常量（API_BASE_URL、STORAGE_KEYS）
└── style/                      # 全局样式
```

---

## 6. 开发约定

### 6.1 代码风格

- 所有注释、文档、日志、API 响应消息使用**中文**。
- 后端使用 CommonJS（`require` / `module.exports`），不使用 ES Module。
- 前端 Admin 使用 ES Module（`import` / `export`），`package.json` 已标记 `"type": "module"`。
- 前端 Uniapp 使用 ES Module。
- 命名：数据库表和字段使用 `snake_case`，JavaScript 变量和函数使用 `camelCase`，类名使用 `PascalCase`。
- 文件名使用 `kebab-case.js`。

### 6.2 数据库约定

- **软删除**：所有业务数据通过 `deleted_at` 字段实现软删除，不在查询中暴露已删除记录（除非显式传入 `withDeleted=true`）。
- **数据版本**：`biz_data` 表有 `version` 字段，每次更新自动 +1（当前未做乐观锁冲突检测，仅记录版本号）。
- **操作历史**：`biz_data_history` 表自动记录每次 create / update / delete 的变更前后快照。
- **系统字段**：`created_at`, `updated_at`, `created_by`, `updated_by`, `deleted_at`, `deleted_by`, `version` 为系统保留字段，业务配置中不应重复定义同名字段。
- **JSON 存储**：业务字段统一存入 `data_json`，排序和过滤时通过 `json_extract(data_json, '$.fieldName')` 查询。
- **索引**：`biz_data` 表已对 `entity_name`、`status`、`owner_id`、`created_at`、`deleted_at` 建立复合索引。

### 6.3 API 开发约定

- 所有业务路由需经过 `authenticate` 中间件。
- 实体操作需校验权限码，格式为 `${entityName}:${action}`（如 `product:read`、`purchase_order:create`）。
- 使用 `response.success()` / `response.error()` 等工具函数包装响应，确保格式统一。
- 业务错误通过抛出 `Error` 并附加 `statusCode` 属性，由 `error-handler.js` 统一捕获和格式化。
- 数据库操作全部使用 Knex 参数化查询，禁止字符串拼接 SQL。

### 6.4 脚本开发约定

- 脚本内容存储在 `sys_script.script_content` 字段中。
- 脚本接收的参数按顺序为：`data`、`oldData`、`db`、`user`、`entityManager`。
- 脚本应为异步 IIFE 形式（因为当前用 `new Function` 包裹为 `async () => { ... }`）。
- 脚本异常会阻断业务操作，`after_insert` 异常会触发回滚（删除刚插入记录）。

### 6.5 版本控制与文档同步约定（重点）

- **代码提交**：任何代码变更完成后，必须及时提交到 Git。提交信息应简明描述本次改动的目的和范围，避免大量未提交的本地修改累积。
- **文档同步**：当修改涉及架构设计、数据库结构、API 接口、配置约定、业务流程等设计方案变动时，必须同步更新相关文档（`docs/` 目录下的设计文档、`AGENTS.md`、`development-progress/README.md` 等），确保文档与代码实现始终保持一致。
- **一致性检查**：在提交前快速自查——如果改了接口却没改文档，改了配置却没更新指南，应补充后再提交。

---

## 7. 安全注意事项

### 7.1 认证与授权

- JWT Secret 通过环境变量 `JWT_SECRET` 配置，**生产环境必须修改默认值**（当前默认值为 `default_secret_change_me`）。
- Token 有效期默认 2 小时（`JWT_EXPIRES_IN=7200`），刷新 Token 默认 7 天。
- 密码使用 `bcryptjs` 哈希存储，登录接口有防暴力破解的隐藏保护（当前未显式实现速率限制，建议生产环境在 Nginx 层补充）。
- RBAC 权限粒度到实体操作级别，超管角色（`super_admin`）拥有所有权限。

### 7.2 租户隔离

- 租户数据库完全隔离（独立 `.db` 文件），不存在跨租户 SQL 查询。
- `tenant-resolver.js` 会校验租户是否有效、是否过期。
- 平台管理接口（`/api/admin/...`）**不经过**租户解析，直接操作平台库。

### 7.3 脚本安全（重要）

- **当前实现使用 `new Function` 执行用户脚本，存在代码注入和逃逸风险。**
- 依赖列表中已包含 `vm3` 的继任者 `vm2`，但代码中尚未替换。
- **修改建议**：将 `entity-manager.js` 中的 `executeEntityScripts` 函数从 `new Function` 改为 `vm2` 的 `VM` 沙箱，并严格限制全局对象、执行时间和内存。

### 7.4 文件上传

- 上传文件限制 50MB，允许的 MIME 类型：`image/jpeg`、`image/png`、`image/gif`、`application/pdf`、`application/msword`。
- 文件按租户隔离存储在 `data/tenants/{tenantCode}/files/` 下。
- 静态文件服务通过 `/files` 路由暴露，当前未做额外的访问权限校验（建议后续补充）。

### 7.5 敏感配置

- `server/.env` 文件包含 JWT Secret 等敏感信息，已被 `.gitignore` 保护（`.env.local`、`.env.*.local` 被忽略）。
- 请勿将生产环境的 `.env` 提交到版本控制。

---

## 8. 测试说明

- **当前项目未引入任何测试框架**，`server/tests/` 目录为空。
- 若需补充测试，建议：
  - 后端：引入 `jest` 或 `vitest`，配合 `sqlite3` 内存数据库进行单元测试。
  - 前端：Admin 使用 `vitest` + `@vue/test-utils`；uni-app 使用官方测试方案。
- 当前验证方式：手动通过 API 工具（如 Postman）或前端页面进行端到端业务验证。
- 已有的全链路验证记录见 `development-progress/README.md`（采购入库 -> 库存增加 -> 销售出库 -> 库存扣减 -> 收款确认 -> 余额更新）。

---

## 9. 部署说明

### 9.1 单机部署（初期推荐）

```
云服务器 (1台)
  ├── Nginx :443（反向代理 + SSL）
  ├── Node.js (PM2) :3000（后端服务）
  └── /data/tenants/...（SQLite 数据库 + 文件存储）
```

### 9.2 环境变量

后端通过 `server/.env` 配置（`dotenv` 加载）：

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `NODE_ENV` | `development` | 环境 |
| `PORT` | `3000` | 服务端口 |
| `JWT_SECRET` | `default_secret_change_me` | JWT 密钥（**生产必须修改**） |
| `JWT_EXPIRES_IN` | `7200` | Token 有效期（秒） |
| `JWT_REFRESH_EXPIRES_IN` | `604800` | 刷新 Token 有效期（秒） |
| `DB_BASE_PATH` | `./data` | 数据库根目录 |
| `PLATFORM_DB_PATH` | `./data/platform/platform.db` | 平台库路径 |
| `LOG_LEVEL` | `info` | 日志级别 |

### 9.3 备份策略

- SQLite 数据库为单文件，可直接复制 `.db` 文件进行备份。
- 建议每日凌晨自动复制 `data/tenants/` 和 `data/platform/` 到备份目录，保留 7 天。
- 生产环境建议开启 SQLite WAL 模式以提升并发性能（当前未开启）。

---

## 10. 已知问题与风险

1. **终端中文乱码**：Windows bash 终端中 JSON 响应的中文显示为乱码，但数据存储正常。
2. **SQLite WAL 模式未开启**：大数据量并发时可能有锁竞争，预留了迁移到 PostgreSQL 的路径（Knex 抽象层不变）。
3. **脚本引擎安全**：当前使用 `new Function` 执行脚本，生产环境应替换为 `vm2`。
4. **子表编辑缺失**：采购/销售单据的明细（items）目前用 JSON 存储，前端无专门的子表编辑组件。
5. **流程引擎前端缺失**：审批待办列表 UI 尚未开发。
6. **报表引擎缺失**：后端接口和前端图表组件尚未开发。
7. **无自动化测试**：整个项目目前没有单元测试或集成测试。

---

## 11. 常用开发参考

### 11.1 默认登录信息

- 租户编码：`default`
- 用户名：`admin`
- 密码：`admin123`

### 11.2 关键文件速查

| 需求 | 文件 |
|------|------|
| 修改后端端口 / JWT 配置 | `server/config/index.js` |
| 修改数据库路径 | `server/config/index.js` / `.env` |
| 新增实体字段类型支持 | `server/core/entity-manager.js` (`_validateData`) |
| 新增业务脚本触发点 | `server/core/entity-manager.js` (`executeEntityScripts`) |
| 修改权限校验逻辑 | `server/middleware/rbac.js` |
| 修改租户识别方式 | `server/middleware/tenant-resolver.js` |
| 新增后端路由 | `server/routes/` -> `index.js` 注册 |
| 修改 Admin 代理目标 | `admin/vite.config.js` |
| 修改 uni-app 代理目标 | `uniapp/vite.config.js` |
| 新增业务模块配置 | `server/seeds/phase2-business-modules.js`（参考后追加种子或手动调用 API） |

### 11.3 开发恢复上下文

若开发中断后恢复，先阅读 `development-progress/README.md`，其中记录了：
- 当前阶段与完成内容
- 已实现的业务模块、脚本、流程
- 全链路业务验证的 API 调用示例
- 上一次 Git 提交记录
- 下一步计划
