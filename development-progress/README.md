# 低代码ERP - 开发进度跟踪

> 用于意外中断开发时快速恢复上下文。

## 当前阶段：Phase 2 - 业务模块配置（已完成）

## 总体进度

| 阶段 | 状态 | 进度 |
|------|------|------|
| Phase 1: 平台核心 | 🟢 已完成 | 100% |
| Phase 2: 业务模块 | 🟢 已完成 | 100% |
| Phase 3: 多端适配与设计器 | ⚪ 未开始 | 0% |
| Phase 4: 完善与部署 | ⚪ 未开始 | 0% |

## Phase 2 完成内容

### 业务模块配置（server/seeds/phase2-business-modules.js）

| 模块 | 实体数量 | 字段数量 | 核心功能 |
|------|---------|---------|---------|
| **采购管理** | 3 | 28 | 采购订单审批 → 采购入库 → 库存自动增加 |
| **销售管理** | 3 | 28 | 销售订单审批 → 销售出库 → 库存自动扣减 |
| **库存管理** | 5 | 43 | 库存台账、出入库、调拨、盘点 |
| **财务管理** | 3 | 23 | 账户管理、收款付款、余额自动更新 |
| **合计** | **14** | **122** | 完整进销存+财务闭环 |

### 脚本引擎集成（server/core/entity-manager.js）

在 EntityManager 的 `create` / `update` / `delete` 方法中增加了脚本触发点：

| 触发时机 | 执行点 |
|----------|--------|
| `before_insert` | 插入前校验（如库存充足性检查） |
| `after_insert` | 插入后联动（如入库后自动增库存） |
| `before_update` | 更新前校验 |
| `after_update` | 更新后联动（如确认收款后更新余额） |

### 已实现的业务脚本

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
| Vue3 Admin | http://localhost:5174 | 🟢 运行中 |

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
│   ├── seeds/
│   │   ├── default-entities.js      # Phase 1: 基础数据模块
│   │   └── phase2-business-modules.js # Phase 2: 业务模块
│   └── ...
├── uniapp/                     # uni-app业务端
└── admin/                      # Vue3 Admin管理后台
```

## Git提交记录

```
e4400e8 feat: Phase 2 业务模块配置完成
6e02280 feat: 初始化低代码ERP项目 - Phase 1完成
```

## 关键配置

- 后端端口：`3108`
- uni-app H5端口：`5175`
- Admin端口：`5174`
- 默认租户：`default`
- 默认账号：`admin` / `admin123`

## 启动命令

```bash
# 后端
cd server && node app.js

# uni-app H5
cd uniapp && npm run dev:h5

# Admin管理后台
cd admin && npm run dev
```

## 已知问题

1. **终端中文乱码**：Windows bash终端中JSON响应的中文显示为乱码，但数据存储正常
2. **SQLite WAL模式**：尚未开启，大数据量并发时可能有锁竞争
3. **脚本引擎安全**：当前使用 `new Function` 执行脚本，生产环境应替换为 vm2
4. **子表编辑**：采购/销售单据的明细(items)目前用JSON存储，前端无专门的子表编辑组件
5. **流程引擎前端**：审批待办列表UI尚未开发
6. **报表引擎**：后端接口和前端图表组件尚未开发

## 上次开发中断点

- Phase 1 和 Phase 2 均已完成
- 进销存+财务核心业务流程已打通
- 下一步：Phase 3 多端适配与设计器 或 Phase 4 完善与部署
