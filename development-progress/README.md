# 低代码ERP - 开发进度跟踪

> 用于意外中断开发时快速恢复上下文。

## 当前阶段：Phase 3 - 多端适配与设计器（已完成）

## 总体进度

| 阶段 | 状态 | 进度 |
|------|------|------|
| Phase 1: 平台核心 | 🟢 已完成 | 100% |
| Phase 2: 业务模块 | 🟢 已完成 | 100% |
| Phase 3: 多端适配与设计器 | 🟢 已完成 | 100% |
| Phase 4: 完善与部署 | ⚪ 未开始 | 0% |

## Phase 1 完成内容

### 后端平台核心

| 模块 | 文件 | 功能 |
|------|------|------|
| **Express 骨架** | `server/app.js` | 中间件链、路由挂载、优雅关闭 |
| **多租户数据库** | `server/core/db.js` | 平台库 + 租户独立 SQLite 文件，自动切换 |
| **租户解析** | `server/middleware/tenant-resolver.js` | `X-Tenant-Code` 头解析，租户 DB 按需初始化 |
| **JWT 认证** | `server/middleware/auth.js` | Token 生成/验证/刷新，用户加载到上下文 |
| **请求上下文** | `server/core/context.js` | cls-hooked 实现，异步调用透传 db/user |
| **通用 CRUD** | `server/core/entity-manager.js` | 所有业务实体统一增删改查，biz_data JSON 存储 |
| **元数据缓存** | `server/core/metadata-cache.js` | 租户级实体/字段/页面缓存，热刷新 |
| **工作流引擎** | `server/core/workflow-engine.js` | 流程定义解析、实例启动、节点流转、待办/已办 |
| **编码生成** | `server/core/sequence.js` | 按规则自动生成单据编号（PO/PI/SO 等） |
| **脚本引擎** | `server/core/entity-manager.js` | `new Function` 沙箱执行 before/after 脚本 |

### 前端基础

| 模块 | 文件 | 功能 |
|------|------|------|
| **uni-app 动态表单** | `uniapp/src/components/lc-form/DynamicForm.vue` | 根据元数据渲染表单，支持 10+ 字段类型 |
| **uni-app 动态列表** | `uniapp/src/components/lc-list/DataList.vue` | 搜索、下拉刷新、触底加载、操作按钮 |
| **uni-app 登录** | `uniapp/src/pages/login/login.vue` | 账号密码登录，JWT 存储 |
| **Vue3 Admin 仪表盘** | `admin/src/views/dashboard/index.vue` | 动态实体数据表格、统计卡片、增删改查 |
| **API 代理** | `admin/vite.config.js` / `uniapp/vite.config.js` | `/api` 代理到 `localhost:3108` |

### 数据库迁移

| 迁移文件 | 内容 |
|----------|------|
| `001_create_sys_entities.js` | sys_entity、sys_field 表 |
| `002_create_sys_pages_and_menus.js` | sys_page、sys_menu 表 |
| `003_create_sys_workflows.js` | sys_workflow、sys_workflow_instance、sys_workflow_task 表 |
| `004_create_sys_scripts.js` | sys_script 表 |
| `005_create_users_roles_permissions.js` | sys_user、sys_role、sys_permission、关联表 |
| `006_create_biz_data.js` | biz_data 统一业务数据表 |

### 种子数据

| 文件 | 内容 |
|------|------|
| `default-entities.js` | 商品、供应商、客户、仓库等基础实体 + 字段 + 菜单 |

---

## Phase 3 完成内容

### 1. uni-app 微信小程序适配

| 文件 | 功能 |
|------|------|
| `uniapp/src/utils/platform.js` | 跨平台工具：平台检测、微信登录、扫码、选图、分享 |
| `uniapp/src/pages/login/login.vue` | 微信小程序一键登录 + 账号密码双入口 |
| `uniapp/src/components/lc-form/DynamicForm.vue` | 条码字段扫码按钮（小程序）、图片上传平台适配 |
| `uniapp/src/components/lc-list/DataList.vue` | 分享操作、平台分享事件 |
| `uniapp/src/manifest.json` | mp-weixin 完整编译配置、相机权限 |

**后端微信登录 API**：`POST /api/auth/weixin-login`（code 换 token，自动绑定 admin 账号）

### 2. Admin 三大设计器

#### 实体设计器 (`admin/src/views/entity-designer/index.vue`)

| 功能 | 状态 |
|------|------|
| 实体 CRUD API | ✅ `/admin/designer/entities` |
| 字段 CRUD API | ✅ `/admin/designer/entities/:name/fields` |
| 字段拖拽排序 | ✅ sortablejs 行级拖拽，自动保存 sort_order |
| 发布实体 | ✅ 刷新元数据缓存 |
| 版本历史 | ✅ 右侧面板 tab，支持快照/回滚/删除 |

#### 页面设计器 (`admin/src/views/page-designer/index.vue`)

| 功能 | 状态 |
|------|------|
| 页面 CRUD API | ✅ `/admin/designer/pages` |
| 画布组件拖拽 | ✅ HTML5 drag & drop，5 种组件模板 |
| 组件排序/删除 | ✅ 上移/下移/删除 |
| 发布联动菜单 | ✅ 发布对话框：自动生成菜单 + 父菜单选择 |
| 版本历史 | ✅ el-tabs 内"版本历史"tab |

#### 工作流设计器 (`admin/src/views/workflow-designer/index.vue`)

| 功能 | 状态 |
|------|------|
| 工作流 CRUD API | ✅ `/admin/designer/workflows` |
| 可拖拽画布 | ✅ 节点卡片自由拖动，x/y 坐标持久化 |
| SVG 连线可视化 | ✅ 贝塞尔曲线连接节点，箭头标记 |
| 节点属性编辑 | ✅ 点击节点弹出属性面板 |
| 版本历史 | ✅ el-tabs 内"版本历史"tab |

### 3. 设计器 API 体系 (`server/routes/admin/designer.js`)

| 资源 | 接口 | 功能 |
|------|------|------|
| **实体** | `GET/POST/PUT/DELETE /entities/:name` | 实体 CRUD + publish |
| **字段** | `POST/PUT/DELETE /entities/:name/fields/:id` | 字段管理 |
| **页面** | `GET/POST/PUT/DELETE /pages/:id` | 页面 CRUD + publish（联动菜单） |
| **工作流** | `GET/POST/PUT/DELETE /workflows/:id` | 工作流 CRUD + publish |
| **菜单** | `GET/POST/PUT/DELETE /menus/:id` | 菜单树管理 |
| **版本** | `POST /snapshots` | 创建快照 |
| | `GET /versions?type=&code=` | 版本列表 |
| | `POST /versions/:id/rollback` | 事务回滚（实体/页面/工作流/菜单） |
| | `DELETE /versions/:id` | 删除版本 |

### 4. 菜单与页面联动

- **动态侧边栏**：`admin/src/components/MenuTree.vue` 递归组件，从 `/api/metadata/menu` 动态加载
- **发布自动创建菜单**：选择父菜单后，发布页面自动生成/更新对应菜单项

### 5. 版本控制

- **数据库表**：`sys_version_history`（008 迁移）
- **快照内容**：完整对象状态 JSON（实体含字段、页面含配置、工作流含节点和流转）
- **回滚机制**：事务性恢复，覆盖 sys_entity/sys_field/sys_page/sys_workflow/sys_menu

## Phase 2 完成内容（保留）

### 业务模块配置

| 模块 | 实体数量 | 字段数量 | 核心功能 |
|------|---------|---------|---------|
| **采购管理** | 3 | 28 | 采购订单审批 → 采购入库 → 库存自动增加 |
| **销售管理** | 3 | 28 | 销售订单审批 → 销售出库 → 库存自动扣减 |
| **库存管理** | 5 | 43 | 库存台账、出入库、调拨、盘点 |
| **财务管理** | 3 | 23 | 账户管理、收款付款、余额自动更新 |
| **合计** | **14** | **122** | 完整进销存+财务闭环 |

### 业务脚本

| 脚本编码 | 触发实体 | 触发时机 | 功能 |
|----------|---------|---------|------|
| `purchase_in_add_stock` | purchase_in | after_insert | 采购入库后自动增加库存台账 |
| `sale_out_deduct_stock` | sale_out | after_insert | 销售出库后自动扣减库存台账 |
| `stock_out_validate` | sale_out | before_insert | 出库前校验库存是否充足 |
| `receipt_update_balance` | receipt | after_update | 收款确认后更新账户余额 |

### 审批流程

| 流程编码 | 适用实体 | 节点 |
|----------|---------|------|
| `purchase_approval` | purchase_order | 草稿 → 待审核 → 已通过/已驳回 |
| `sale_approval` | sale_order | 草稿 → 待审核 → 已通过/已驳回 |

## 全链路业务验证记录

```bash
# 1. 采购入库 50台 iPhone → 仓库4
POST /api/entity/purchase_in
  → 库存台账自动生成: 仓库4 iPhone 50台

# 2. 销售出库 20台 iPhone ← 仓库4
POST /api/entity/sale_out
  → 库存台账自动更新: 仓库4 iPhone 30台 (50-20)

# 3. 创建现金账户（余额10000）
POST /api/entity/account
  → current_balance: 10000

# 4. 创建收款单5000元（草稿）
POST /api/entity/receipt
  → status: draft, 账户余额不变

# 5. 确认收款单
PATCH /api/entity/receipt/13 {status: "confirmed"}
  → 账户余额自动更新: 15000 (10000+5000)
```

## 运行中的服务

| 服务 | 地址 | 状态 |
|------|------|------|
| 后端API | http://localhost:3108 | 🟢 运行中 |
| uni-app H5 | http://localhost:5175 | 🟢 运行中 |
| Vue3 Admin | http://localhost:5180 | 🟢 运行中 |
| 平台管理后台 | http://localhost:5181 | 🟢 运行中 |

## 环境信息

| 项目 | 值 |
|------|-----|
| Node.js版本 | 20.19.3 |
| 数据库 | SQLite3 |
| 后端框架 | Express 4.18.2 |
| ORM | Knex.js 3.1.0 |
| 上下文传递 | cls-hooked |
| 前端跨端 | uni-app (Vue3 + Vite) |
| 管理后台 | Vue3 + Element Plus |

## 项目目录结构

```
lowERP/
├── docs/                       # 7份完整设计文档
├── development-progress/       # 开发进度跟踪
├── server/                     # 后端服务
│   ├── app.js
│   ├── core/                   # 低代码引擎核心
│   │   ├── entity-manager.js   # 通用CRUD + 脚本触发
│   │   ├── workflow-engine.js  # 审批流程引擎
│   │   ├── sequence.js         # 编码自动生成
│   │   └── ...
│   ├── routes/admin/
│   │   └── designer.js         # 设计器完整API（实体/页面/工作流/菜单/版本）
│   ├── seeds/
│   │   ├── default-entities.js      # Phase 1: 基础数据模块
│   │   └── phase2-business-modules.js # Phase 2: 业务模块
│   └── migrations/tenant/
│       └── 008_create_version_history.js  # 版本控制表
├── uniapp/                     # uni-app业务端
└── admin/                      # Vue3 Admin管理后台
    ├── src/components/
    │   ├── MenuTree.vue        # 递归菜单组件
    │   └── VersionHistory.vue  # 版本历史组件
    └── src/views/
        ├── entity-designer/    # 实体设计器
        ├── page-designer/      # 页面设计器
        ├── workflow-designer/  # 工作流设计器
        └── dashboard/          # 动态菜单仪表盘
```

## Git提交记录

```
89905e0 feat(phase3): version control for entity/page/workflow
63ca82f feat(phase3): menu-page linkage — auto-create menu on publish
528f3c6 feat(phase3): designer interaction enhancements
3f1c48b feat(phase3): designer APIs + frontend wiring
0618822 feat(phase3): multi-platform adaptation and designers
e4400e8 feat: Phase 2 业务模块配置完成
6e02280 feat: 初始化低代码ERP项目 - Phase 1完成
```

## 关键配置

- 后端端口：`3108`
- uni-app H5端口：`5175`
- Admin端口：`5180`
- 平台管理后台端口：`5181`
- 默认租户：`default`
- 默认账号：`admin` / `admin123`

## 启动命令

```bash
# 后端
cd server && node app.js

# uni-app H5
cd uniapp && npm run dev:h5

# 微信小程序编译
cd uniapp && npm run build:mp-weixin

# Admin管理后台
cd admin && npm run dev

# 平台管理后台
cd platform-admin && npm run dev
```

## 已知问题

1. **终端中文乱码**：Windows bash终端中JSON响应的中文显示为乱码，但数据存储正常
2. **SQLite WAL模式**：尚未开启，大数据量并发时可能有锁竞争
3. **脚本引擎安全**：当前使用 `new Function` 执行脚本，生产环境应替换为 vm2
4. **子表编辑**：采购/销售单据的明细(items)目前用JSON存储，前端无专门的子表编辑组件
5. **流程引擎前端**：审批待办列表UI尚未开发
6. **报表引擎**：后端接口和前端图表组件尚未开发
7. **Admin 主包体积**：index.js 超过 1MB，应进行代码分割优化

## 上次开发中断点

- Phase 3 全部完成：多端适配、三大设计器、API对接、交互增强、菜单联动、版本控制
- 下一步：Phase 4 完善与部署，或 uni-app 小程序真机调试
