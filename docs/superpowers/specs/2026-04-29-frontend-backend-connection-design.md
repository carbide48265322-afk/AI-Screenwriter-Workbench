# 第一优先级：打通前后端通路 — 设计文档

**版本：** V1.0
**日期：** 2026-04-29
**分支：** feature/backend-user-auth
**方案：** 方案 B（生产级骨架）

---

## 目标

打通前后端完整数据通路，实现：用户注册/登录 → 查看项目列表 → 创建项目 → 进入编辑器加载真实节点数据。

## 任务清单

| # | 任务 | 产出 |
|---|------|------|
| 1 | 后端：修复数据库自动建表 | `main.py` lifespan 中 create_all |
| 2 | 前端：API 层 + 认证（axios + Token + 登录/注册页 + 路由守卫） | services/apiClient.ts, services/authService.ts, store/authStore.ts, views/Auth/ |
| 3 | 前端：项目列表页（Dashboard） | views/Dashboard/DashboardPage.tsx, services/projectService.ts |
| 4 | 前端：编辑器对接后端（加载真实项目节点树） | views/Editor/ 中的 Canvas 区域渲染节点树 |

## 不做

- refresh token 端点（暂不实现）
- React Flow 画布拖拽（第二优先级）
- Zustand 画布状态管理（第二优先级）
- AI 模块、导出模块（第三优先级）

---

## 设计 Section 1：后端修复 — 数据库自动建表

**问题**：`init_db()` 只做 `SELECT 1`，没有建表。API 调用会报 "relation does not exist"。

**方案**：在 `main.py` 的 `lifespan` 中调用 `Base.metadata.create_all`。

**修改文件**：`backend/app/main.py`

**实现要点**：
- 导入所有模块的 Model（确保 metadata 注册完整）
- `lifespan` 启动阶段：`await conn.run_sync(Base.metadata.create_all)`
- `lifespan` 关闭阶段：`await close_db()`

**验证**：启动后端 → `POST /api/v1/users/register` → 201 + 用户数据

---

## 设计 Section 2：前端 API 层 + 认证

### 2.1 API 客户端封装

**新建文件**：`frontend/src/services/apiClient.ts`

- 基于 axios 创建实例，baseURL 为空（走 Vite 代理）
- 请求拦截器：从 `localStorage` 读取 token，注入 `Authorization: Bearer <token>`
- 响应拦截器：401 → 清除 token → 跳转登录页；403 → 提示无权限；409 → 提示版本冲突
- 统一响应解包：`response.data.data` 提取业务数据

### 2.2 认证 Store（Zustand）

**新建文件**：`frontend/src/store/authStore.ts`

- 状态：`user` (UserResponse | null)、`token` (string | null)、`isAuthenticated` (boolean)
- 操作：`login(email, password)` → 调用 API → 存储 token 到 localStorage → 设置 user
- 操作：`register(email, username, password)` → 调用 API → 自动登录
- 操作：`logout()` → 清除 token + user → 跳转登录页
- 操作：`checkAuth()` → 应用启动时从 localStorage 恢复 token，调用 `/users/me` 验证有效性
- 持久化：token 存 localStorage，user 状态启动时从 API 恢复

### 2.3 登录/注册页面

**新建文件**：`frontend/src/views/Auth/LoginPage.tsx`、`RegisterPage.tsx`

- 简洁表单：邮箱 + 密码（登录）；邮箱 + 用户名 + 密码（注册）
- 使用 ShadCN UI 风格（Tailwind CSS）
- 表单校验：邮箱格式、密码长度 ≥ 6
- 错误提示：API 返回的错误信息直接展示
- 注册成功后自动登录并跳转 Dashboard

### 2.4 路由守卫

**修改文件**：`frontend/src/App.tsx`

- 新增路由：`/login`、`/register`、`/dashboard`、`/project/:projectId`
- `ProtectedRoute` 组件：检查 `authStore.isAuthenticated`，未认证则重定向到 `/login`
- `/login` 和 `/register` 页面已认证则重定向到 `/dashboard`
- 应用启动时调用 `authStore.checkAuth()` 恢复登录状态

### 2.5 TypeScript 类型

**新建文件**：`frontend/src/types/user.ts`、`frontend/src/types/api.ts`

- 与后端 Pydantic schema 对齐
- `ApiResponse<T>` 通用响应类型
- `UserResponse`、`Token`、`UserCreate` 类型

---

## 设计 Section 3：前端项目列表页（Dashboard）

### 3.1 项目 Store（Zustand）

**新建文件**：`frontend/src/store/projectStore.ts`

- 状态：`projects` (Project[])、`loading` (boolean)
- 操作：`fetchProjects()` → 调用 `GET /api/v1/projects` → 更新列表
- 操作：`createProject(title, description)` → 调用 `POST /api/v1/projects` → 追加到列表
- 操作：`deleteProject(id)` → 调用 `DELETE /api/v1/projects/{id}` → 从列表移除

### 3.2 Dashboard 页面

**新建文件**：`frontend/src/views/Dashboard/DashboardPage.tsx`

- 顶部：应用标题 + 用户信息（头像/用户名）+ 退出按钮
- 主体：项目卡片网格（标题、描述、创建时间、状态）
- 操作：新建项目按钮 → 弹出模态框（标题 + 描述）→ 创建后跳转编辑器
- 操作：项目卡片点击 → 跳转 `/project/{id}`
- 操作：删除项目 → 确认对话框 → 删除后刷新列表
- 空状态：无项目时显示"创建你的第一个项目"引导

### 3.3 项目 Service

**新建文件**：`frontend/src/services/projectService.ts`

- `getProjects()` → `GET /api/v1/projects`
- `createProject(data)` → `POST /api/v1/projects`
- `getProject(id)` → `GET /api/v1/projects/{id}`
- `deleteProject(id)` → `DELETE /api/v1/projects/{id}`

---

## 设计 Section 4：编辑器对接后端

### 4.1 编辑器加载真实数据

**修改文件**：`frontend/src/views/Editor/Editor.tsx`

- 从 URL 参数获取 `projectId`
- 启动时调用 `GET /api/v1/projects/{id}` 获取项目信息
- 调用 `GET /api/v1/projects/{id}/nodes` 获取节点树
- 将节点树数据传递给 Canvas 区域渲染

### 4.2 节点树渲染（递归列表）

**修改文件**：`frontend/src/views/Editor/Canvas/CanvasContainer.tsx`

- 接收 `nodeTree` 数据，递归渲染为可折叠的树形列表
- 每个节点显示：类型标签（颜色区分）+ 标题 + AI 状态图标
- 点击节点 → 右侧 Panel 显示节点详情（title + content）
- 折叠/展开子节点
- 这是临时渲染方案（React Flow 画布在第二优先级实现）

### 4.3 右侧 Panel 对接

**修改文件**：`frontend/src/views/Editor/Panel/Panel.tsx`

- 选中节点时：显示节点 title + content（JSON 格式化展示）
- 未选中时：显示"选择节点以编辑属性"提示

---

## 新增文件清单

```
frontend/src/
├── services/
│   ├── apiClient.ts          # [新建] axios 封装 + 拦截器
│   ├── authService.ts        # [新建] 认证 API
│   └── projectService.ts     # [新建] 项目 API
├── store/
│   ├── authStore.ts          # [新建] 认证状态（Zustand）
│   └── projectStore.ts       # [新建] 项目状态（Zustand）
├── types/
│   ├── user.ts               # [新建] 用户类型
│   └── api.ts                # [新建] API 通用类型
├── views/
│   ├── Auth/
│   │   ├── LoginPage.tsx     # [新建] 登录页
│   │   └── RegisterPage.tsx  # [新建] 注册页
│   └── Dashboard/
│       └── DashboardPage.tsx # [新建] 项目列表页
```

## 修改文件清单

```
backend/app/main.py                    # [修改] 添加自动建表
frontend/src/App.tsx                   # [修改] 路由重构 + 路由守卫
frontend/src/views/Editor/Editor.tsx   # [修改] 加载真实项目数据
frontend/src/views/Editor/Canvas/CanvasContainer.tsx  # [修改] 渲染节点树
frontend/src/views/Editor/Panel/Panel.tsx             # [修改] 显示节点详情
```

## 验证标准

1. 注册新用户 → 自动登录 → 跳转 Dashboard
2. Dashboard 显示空状态 → 创建项目 → 项目卡片出现
3. 点击项目卡片 → 进入编辑器 → 看到真实节点树（空项目显示空状态）
4. 在编辑器中创建节点（通过临时按钮）→ 节点出现在树中
5. 退出登录 → 跳转登录页 → 重新登录 → 恢复到 Dashboard
