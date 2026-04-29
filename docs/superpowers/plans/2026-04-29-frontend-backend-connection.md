# 第一优先级：打通前后端通路 — 实施计划

**版本：** V1.0
**日期：** 2026-04-29
**分支：** feature/backend-user-auth
**设计文档：** [2026-04-29-frontend-backend-connection-design.md](./2026-04-29-frontend-backend-connection-design.md)

---

## 概览

本计划将设计文档中的 4 个 Section 拆解为 **10 个可独立执行、可验证的 Task**。每个 Task 遵循"修改 → 验证"的节奏，完成后可独立 commit。

### 依赖关系

```
T1 (后端修复) ──────────────────────────────────────────┐
                                                        ├── T6 (路由守卫) ── T7 (登录注册页)
T2 (TS 类型) ── T3 (apiClient) ── T4 (authStore) ──────┤
                                                        ├── T8 (Dashboard)
                                                        └── T9 (编辑器对接) ── T10 (节点树渲染)
T5 (projectStore + projectService) ──────────────────────┘
```

**关键路径：** T1 → T2 → T3 → T4 → T6 → T7 → T8 → T9 → T10

**可并行：** T5 与 T4 并行；T8 与 T7 并行

---

## Task 1：后端 — 修复数据库自动建表 + 修复 bug

**目的：** 让后端启动时自动创建所有表，并修复已知的 runtime bug。

**修改文件：**
- `backend/app/main.py` — 添加 lifespan，启动时 create_all
- `backend/app/db/session.py` — 修复 `check_db_health()` 缺少 `text()` 包装

**具体步骤：**

### Step 1.1：修改 `main.py`

在文件顶部添加导入：

```python
from contextlib import asynccontextmanager
from sqlalchemy.ext.asyncio import AsyncSession

# 导入所有模型，确保 metadata 注册完整
from app.modules.user.model import Base as UserBase, User
from app.modules.project.model import Base as ProjectBase, Project, Node, NodeResource
from app.db.session import init_db, close_db
```

添加 lifespan 函数（在 `app = FastAPI(...)` 之前）：

```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan: startup and shutdown."""
    # Startup
    logger.info("application_starting")
    await init_db()

    # Create all tables (dev mode only; production uses Alembic)
    if settings.ENVIRONMENT == "development":
        async with engine.begin() as conn:
            await conn.run_sync(UserBase.metadata.create_all)
            await conn.run_sync(ProjectBase.metadata.create_all)
        logger.info("database_tables_created")
    yield
    # Shutdown
    await close_db()
    logger.info("application_stopped")
```

将 `app = FastAPI(...)` 改为：

```python
app = FastAPI(
    title="AI编剧工作台",
    description="基于无限画布的AI辅助编剧工具",
    version="0.1.0",
    docs_url="/docs" if settings.ENVIRONMENT == "development" else None,
    redoc_url="/redoc" if settings.ENVIRONMENT == "development" else None,
    lifespan=lifespan,
)
```

同时需要导入 engine：

```python
from app.db.session import init_db, close_db, engine
```

### Step 1.2：修复 `session.py` 的 `check_db_health()`

```python
# 修改前（第 68 行）：
await session.execute("SELECT 1")

# 修改后：
from sqlalchemy import text
await session.execute(text("SELECT 1"))
```

> 注意：文件顶部已有 `from sqlalchemy import text` 的局部导入（在 `init_db` 内），但 `check_db_health()` 函数体中没有使用。需要将 `text` 的导入移到文件顶部，或在 `check_db_health` 中添加局部导入。

**验证：**
1. 启动后端：`docker compose up backend` 或 `uvicorn app.main:app --reload`
2. 检查日志输出 `database_tables_created`
3. `POST /api/v1/users/register` → 201 + 用户数据
4. `GET /api/health` → `{"status": "ok"}`

**提交信息：** `fix: add lifespan for auto table creation and fix check_db_health bug`

---

## Task 2：前端 — TypeScript 类型定义

**目的：** 与后端 Pydantic schema 对齐，建立前后端数据契约。

**新建文件：**
- `frontend/src/types/api.ts` — 通用 API 响应类型
- `frontend/src/types/user.ts` — 用户相关类型
- `frontend/src/types/project.ts` — 项目 + 节点相关类型

### Step 2.1：`types/api.ts`

```typescript
/** 通用 API 响应包装 */
export interface ApiResponse<T> {
  data: T
  message?: string
}

/** API 错误响应 */
export interface ApiError {
  detail: string
  request_id?: string
}

/** 分页参数 */
export interface PaginationParams {
  skip?: number
  limit?: number
}
```

### Step 2.2：`types/user.ts`

与 `backend/app/modules/user/schema.py` 对齐：

```typescript
import type { UUID } from './api'

export interface UserResponse {
  id: string          // UUID
  email: string
  username: string
  avatar_url: string | null
  created_at: string  // ISO datetime
  updated_at: string
}

export interface Token {
  access_token: string
  refresh_token: string
  token_type: string  // "bearer"
}

export interface UserCreate {
  email: string
  username: string
  password: string    // min_length=8
  avatar_url?: string
}

export interface LoginRequest {
  email: string
  password: string
}
```

### Step 2.3：`types/project.ts`

与 `backend/app/modules/project/schema.py` 对齐：

```typescript
/** 节点类型枚举 */
export type NodeType =
  | 'outline' | 'act' | 'episode'
  | 'script' | 'shot' | 'character' | 'scene'

/** AI 生成状态枚举 */
export type NodeStatus =
  | 'none' | 'pending' | 'generating' | 'done' | 'failed'

/** 画布视口 */
export interface Viewport {
  x: number
  y: number
  zoom: number
}

/** 画布状态 */
export interface CanvasState {
  viewport: Viewport
  node_positions: Record<string, { x: number; y: number }>
  connections: Array<{ id: string; source: string; target: string; label?: string }>
}

/** 项目响应 */
export interface ProjectResponse {
  id: string
  owner_id: string
  title: string
  description: string | null
  status: string
  canvas_state: CanvasState
  created_at: string
  updated_at: string
}

/** 项目创建请求 */
export interface ProjectCreate {
  title: string       // min_length=1, max_length=200
  description?: string
  status?: string     // default "draft"
}

/** 节点内容（联合类型，按 type 区分） */
export type NodeContent = Record<string, unknown>

/** 节点树（递归） */
export interface NodeTree {
  id: string
  project_id: string
  parent_id: string | null
  type: NodeType
  title: string | null
  sort_order: number
  content: NodeContent
  meta: Record<string, unknown>
  version: number
  ai_status: NodeStatus
  created_at: string
  updated_at: string
  children: NodeTree[]
  resources: string[]  // UUID[]
}

/** 节点创建请求 */
export interface NodeCreate {
  type: NodeType
  title?: string
  parent_id?: string
  sort_order?: number
  content?: NodeContent
  meta?: Record<string, unknown>
  version?: number
}
```

**验证：** `npx tsc --noEmit` 无类型错误

**提交信息：** `feat(frontend): add TypeScript type definitions aligned with backend schemas`

---

## Task 3：前端 — API 客户端封装 (axios)

**目的：** 创建统一的 HTTP 客户端，处理 token 注入、401 跳转、错误解包。

**新建文件：**
- `frontend/src/services/apiClient.ts`

**前置依赖：** Task 2（类型定义）

### Step 3.1：创建 `services/apiClient.ts`

```typescript
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'
import type { ApiError } from '@/types/api'

const apiClient = axios.create({
  baseURL: '',  // 走 Vite proxy
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器：注入 token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('access_token')
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// 响应拦截器：统一错误处理
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    if (error.response) {
      const { status, data } = error.response

      if (status === 401) {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        // 避免在登录页重复跳转
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(error)
  },
)

export default apiClient
```

**验证：** 无需单独验证，后续 Task 使用时自然验证。

**提交信息：** `feat(frontend): add axios API client with token injection and error handling`

---

## Task 4：前端 — 认证 Store + Auth Service

**目的：** 实现登录/注册/登出/恢复会话的完整认证流程。

**新建文件：**
- `frontend/src/services/authService.ts`
- `frontend/src/store/authStore.ts`

**前置依赖：** Task 2（类型）、Task 3（apiClient）

### Step 4.1：`services/authService.ts`

**关键注意：** 后端 login 端点使用 `Form` 数据（`email` + `password`），不是 JSON body。

```typescript
import apiClient from './apiClient'
import type { UserResponse, Token, UserCreate } from '@/types/user'

/** 登录 — 后端使用 Form data，不是 JSON */
export async function login(email: string, password: string): Promise<Token> {
  const formData = new URLSearchParams()
  formData.append('email', email)
  formData.append('password', password)

  const { data } = await apiClient.post<Token>('/api/v1/users/login', formData, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
  return data
}

/** 注册 */
export async function register(userData: UserCreate): Promise<UserResponse> {
  const { data } = await apiClient.post<UserResponse>(
    '/api/v1/users/register',
    userData,
  )
  return data
}

/** 获取当前用户信息 */
export async function getCurrentUser(): Promise<UserResponse> {
  const { data } = await apiClient.get<UserResponse>('/api/v1/users/me')
  return data
}
```

### Step 4.2：`store/authStore.ts`

使用 Zustand，token 持久化到 localStorage。

```typescript
import { create } from 'zustand'
import type { UserResponse } from '@/types/user'
import * as authService from '@/services/authService'

interface AuthState {
  user: UserResponse | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean

  login: (email: string, password: string) => Promise<void>
  register: (email: string, username: string, password: string) => Promise<void>
  logout: () => void
  checkAuth: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('access_token'),
  isAuthenticated: false,
  isLoading: true,

  login: async (email, password) => {
    const tokenData = await authService.login(email, password)
    localStorage.setItem('access_token', tokenData.access_token)
    localStorage.setItem('refresh_token', tokenData.refresh_token)
    const user = await authService.getCurrentUser()
    set({ user, token: tokenData.access_token, isAuthenticated: true, isLoading: false })
  },

  register: async (email, username, password) => {
    await authService.register({ email, username, password })
    // 注册成功后自动登录
    await useAuthStore.getState().login(email, password)
  },

  logout: () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    set({ user: null, token: null, isAuthenticated: false, isLoading: false })
  },

  checkAuth: async () => {
    const token = localStorage.getItem('access_token')
    if (!token) {
      set({ isLoading: false })
      return
    }
    try {
      const user = await authService.getCurrentUser()
      set({ user, token, isAuthenticated: true, isLoading: false })
    } catch {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      set({ user: null, token: null, isAuthenticated: false, isLoading: false })
    }
  },
}))
```

**验证：** `npx tsc --noEmit` 无类型错误

**提交信息：** `feat(frontend): add auth service and Zustand auth store`

---

## Task 5：前端 — 项目 Store + Project Service

**目的：** 封装项目 CRUD 操作，供 Dashboard 和 Editor 使用。

**新建文件：**
- `frontend/src/services/projectService.ts`
- `frontend/src/store/projectStore.ts`

**前置依赖：** Task 2（类型）、Task 3（apiClient）

> **可与 Task 4 并行开发。**

### Step 5.1：`services/projectService.ts`

```typescript
import apiClient from './apiClient'
import type {
  ProjectResponse, ProjectCreate,
  NodeTree, NodeCreate,
} from '@/types/project'

export async function getProjects(skip = 0, limit = 100): Promise<ProjectResponse[]> {
  const { data } = await apiClient.get<ProjectResponse[]>('/api/v1/projects', {
    params: { skip, limit },
  })
  return data
}

export async function getProject(id: string): Promise<ProjectResponse> {
  const { data } = await apiClient.get<ProjectResponse>(`/api/v1/projects/${id}`)
  return data
}

export async function createProject(projectData: ProjectCreate): Promise<ProjectResponse> {
  const { data } = await apiClient.post<ProjectResponse>('/api/v1/projects', projectData)
  return data
}

export async function deleteProject(id: string): Promise<void> {
  await apiClient.delete(`/api/v1/projects/${id}`)
}

export async function getProjectNodes(projectId: string): Promise<NodeTree[]> {
  const { data } = await apiClient.get<NodeTree[]>(`/api/v1/projects/${projectId}/nodes`)
  return data
}

export async function createNode(projectId: string, nodeData: NodeCreate) {
  const { data } = await apiClient.post(`/api/v1/projects/${projectId}/nodes`, nodeData)
  return data
}
```

### Step 5.2：`store/projectStore.ts`

```typescript
import { create } from 'zustand'
import type { ProjectResponse, NodeTree } from '@/types/project'
import * as projectService from '@/services/projectService'

interface ProjectState {
  projects: ProjectResponse[]
  currentProject: ProjectResponse | null
  currentNodeTree: NodeTree[]
  isLoading: boolean

  fetchProjects: () => Promise<void>
  createProject: (title: string, description?: string) => Promise<ProjectResponse>
  deleteProject: (id: string) => Promise<void>
  loadProject: (id: string) => Promise<void>
  loadNodeTree: (projectId: string) => Promise<void>
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProject: null,
  currentNodeTree: [],
  isLoading: false,

  fetchProjects: async () => {
    set({ isLoading: true })
    try {
      const projects = await projectService.getProjects()
      set({ projects, isLoading: false })
    } catch {
      set({ isLoading: false })
    }
  },

  createProject: async (title, description) => {
    const project = await projectService.createProject({ title, description })
    set((state) => ({ projects: [project, ...state.projects] }))
    return project
  },

  deleteProject: async (id) => {
    await projectService.deleteProject(id)
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id),
      currentProject: state.currentProject?.id === id ? null : state.currentProject,
    }))
  },

  loadProject: async (id) => {
    const project = await projectService.getProject(id)
    set({ currentProject: project })
  },

  loadNodeTree: async (projectId) => {
    const nodes = await projectService.getProjectNodes(projectId)
    set({ currentNodeTree: nodes })
  },
}))
```

**验证：** `npx tsc --noEmit` 无类型错误

**提交信息：** `feat(frontend): add project service and Zustand project store`

---

## Task 6：前端 — 路由重构 + 路由守卫

**目的：** 添加登录/注册/Dashboard 路由，实现 ProtectedRoute 守卫。

**修改文件：**
- `frontend/src/App.tsx`

**前置依赖：** Task 4（authStore）

### Step 6.1：重写 `App.tsx`

核心变更：
1. 导入 `useAuthStore` 和 `useNavigate`
2. 添加 `ProtectedRoute` 组件
3. 添加 `PublicRoute` 组件（已登录时跳转 Dashboard）
4. 应用启动时调用 `checkAuth()`
5. 新增路由：`/login`、`/register`、`/dashboard`、`/project/:projectId`

```tsx
import React, { useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { ErrorBoundary } from 'react-error-boundary'
import Editor from './views/Editor/Editor'
import OfflineIndicator from './components/OfflineIndicator'
import ErrorFallback from './components/ErrorFallback'
import { useAuthStore } from './store/authStore'

/** 需要认证的路由 */
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

/** 已登录时跳转 Dashboard 的路由（登录/注册页） */
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}

function App() {
  const checkAuth = useAuthStore((s) => s.checkAuth)

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <div className="min-h-screen bg-gray-50">
        <OfflineIndicator />

        <Routes>
          {/* 公开路由 */}
          <Route path="/login" element={<PublicRoute><div>Login Page (Task 7)</div></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><div>Register Page (Task 7)</div></PublicRoute>} />

          {/* 受保护路由 */}
          <Route path="/dashboard" element={<ProtectedRoute><div>Dashboard (Task 8)</div></ProtectedRoute>} />
          <Route path="/project/:projectId" element={<ProtectedRoute><Editor /></ProtectedRoute>} />

          {/* 默认重定向 */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </div>
    </ErrorBoundary>
  )
}

export default App
```

**验证：**
1. 访问 `/` → 重定向到 `/login`（未登录时）
2. 访问 `/dashboard` → 重定向到 `/login`
3. 登录后访问 `/login` → 重定向到 `/dashboard`

**提交信息：** `feat(frontend): add route guards and new route structure`

---

## Task 7：前端 — 登录/注册页面

**目的：** 实现可用的登录和注册表单页面。

**新建文件：**
- `frontend/src/views/Auth/LoginPage.tsx`
- `frontend/src/views/Auth/RegisterPage.tsx`

**修改文件：**
- `frontend/src/App.tsx` — 引入 LoginPage 和 RegisterPage 替换占位符

**前置依赖：** Task 4（authStore）、Task 6（路由）

### Step 7.1：`LoginPage.tsx`

功能要点：
- 邮箱 + 密码表单
- 邮箱格式校验
- 密码长度校验（≥ 8，与后端 `min_length=8` 对齐）
- 错误提示展示 API 返回的 `detail`
- 登录成功后跳转 `/dashboard`
- 底部"没有账号？去注册"链接

### Step 7.2：`RegisterPage.tsx`

功能要点：
- 邮箱 + 用户名 + 密码表单
- 注册成功自动登录（authStore.register 已内置）
- 底部"已有账号？去登录"链接

### Step 7.3：更新 `App.tsx`

将占位 div 替换为实际组件：

```tsx
import LoginPage from './views/Auth/LoginPage'
import RegisterPage from './views/Auth/RegisterPage'

// 在 Routes 中替换：
<Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
<Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
```

**验证：**
1. 注册新用户 → 自动登录 → 跳转 Dashboard
2. 退出 → 登录 → 跳转 Dashboard
3. 密码 < 8 位 → 前端校验拦截
4. 重复邮箱 → 显示后端错误信息

**提交信息：** `feat(frontend): add login and register pages`

---

## Task 8：前端 — Dashboard 项目列表页

**目的：** 实现项目列表展示、创建、删除功能。

**新建文件：**
- `frontend/src/views/Dashboard/DashboardPage.tsx`

**修改文件：**
- `frontend/src/App.tsx` — 引入 DashboardPage 替换占位符

**前置依赖：** Task 5（projectStore）、Task 6（路由）

> **可与 Task 7 并行开发。**

### Step 8.1：`DashboardPage.tsx`

功能要点：
- 顶部栏：应用标题 + 用户名 + 退出按钮
- 主体：项目卡片网格（标题、描述、创建时间、状态 badge）
- "新建项目"按钮 → 内联表单或模态框（标题 + 描述）
- 项目卡片点击 → `navigate(/project/${id})`
- 删除项目 → `window.confirm()` 确认 → 删除
- 空状态：显示"创建你的第一个项目"引导
- 使用 `useProjectStore.fetchProjects()` 加载数据

### Step 8.2：更新 `App.tsx`

```tsx
import DashboardPage from './views/Dashboard/DashboardPage'

// 替换占位：
<Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
```

**验证：**
1. 登录后 → Dashboard 显示空状态
2. 创建项目 → 卡片出现
3. 点击卡片 → 跳转编辑器
4. 删除项目 → 确认后卡片消失

**提交信息：** `feat(frontend): add dashboard page with project CRUD`

---

## Task 9：前端 — 编辑器加载真实项目数据

**目的：** Editor 组件从后端加载项目信息和节点树。

**修改文件：**
- `frontend/src/views/Editor/Editor.tsx`
- `frontend/src/views/Editor/Toolbar/Toolbar.tsx`

**前置依赖：** Task 5（projectStore）、Task 6（路由）

### Step 9.1：修改 `Editor.tsx`

核心变更：
1. 从 `useParams()` 获取 `projectId`
2. 启动时调用 `projectStore.loadProject(projectId)` 和 `projectStore.loadNodeTree(projectId)`
3. 将 `currentNodeTree` 传递给 `CanvasContainer`
4. 将 `currentProject` 信息传递给 `Toolbar`（显示项目标题）
5. 加载中状态处理

```tsx
import React, { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import CanvasContainer from './Canvas/CanvasContainer'
import Sidebar from './Sidebar/Sidebar'
import Panel from './Panel/Panel'
import Toolbar from './Toolbar/Toolbar'
import { useProjectStore } from '@/store/projectStore'

const Editor: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const { currentProject, currentNodeTree, isLoading, loadProject, loadNodeTree } = useProjectStore()

  useEffect(() => {
    if (projectId) {
      loadProject(projectId)
      loadNodeTree(projectId)
    }
  }, [projectId, loadProject, loadNodeTree])

  if (isLoading || !currentProject) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-100">
        <div className="text-gray-500">加载项目...</div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      <Toolbar title={currentProject.title} onBack={() => navigate('/dashboard')} />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <div className="flex-1 relative">
          <CanvasContainer nodeTree={currentNodeTree} />
        </div>
        <Panel />
      </div>
    </div>
  )
}

export default Editor
```

### Step 9.2：修改 `Toolbar.tsx`

接收 `title` 和 `onBack` props：

```tsx
interface ToolbarProps {
  title: string
  onBack: () => void
}

const Toolbar: React.FC<ToolbarProps> = ({ title, onBack }) => {
  // 显示项目标题 + 返回 Dashboard 按钮
}
```

**验证：**
1. 从 Dashboard 点击项目 → Editor 加载项目标题
2. 空项目 → Canvas 区域显示空状态
3. 返回按钮 → 跳转 Dashboard

**提交信息：** `feat(frontend): editor loads real project data from backend`

---

## Task 10：前端 — 节点树渲染（递归列表）

**目的：** 在 Canvas 区域递归渲染节点树，点击节点在 Panel 显示详情。

**修改文件：**
- `frontend/src/views/Editor/Canvas/CanvasContainer.tsx`
- `frontend/src/views/Editor/Panel/Panel.tsx`

**前置依赖：** Task 9（Editor 传递 nodeTree）

### Step 10.1：修改 `CanvasContainer.tsx`

功能要点：
- 接收 `nodeTree: NodeTree[]` props
- 递归渲染为可折叠树形列表
- 每个节点显示：类型标签（颜色区分）+ 标题
- 类型颜色映射：outline=gray, act=purple, episode=blue, script=green, shot=orange, character=pink, scene=teal
- 点击节点 → 设置选中状态（通过 props callback 或简单 state）
- 空树 → 显示"暂无节点，请先创建大纲节点"
- 临时"创建大纲节点"按钮（调用 `projectService.createNode`）

### Step 10.2：修改 `Panel.tsx`

功能要点：
- 接收 `selectedNode: NodeTree | null` props
- 选中时：显示节点 title + content（JSON 格式化展示，用 `<pre>` 标签）
- 未选中时：显示"选择节点以编辑属性"

**验证：**
1. 空项目 → Canvas 显示空状态 + 创建按钮
2. 点击创建 → 大纲节点出现在树中
3. 点击节点 → Panel 显示节点详情

**提交信息：** `feat(frontend): render node tree in canvas and show node details in panel`

---

## 文件变更总览

### 新建文件（12 个）

| 文件 | Task |
|------|------|
| `frontend/src/types/api.ts` | T2 |
| `frontend/src/types/user.ts` | T2 |
| `frontend/src/types/project.ts` | T2 |
| `frontend/src/services/apiClient.ts` | T3 |
| `frontend/src/services/authService.ts` | T4 |
| `frontend/src/store/authStore.ts` | T4 |
| `frontend/src/services/projectService.ts` | T5 |
| `frontend/src/store/projectStore.ts` | T5 |
| `frontend/src/views/Auth/LoginPage.tsx` | T7 |
| `frontend/src/views/Auth/RegisterPage.tsx` | T7 |
| `frontend/src/views/Dashboard/DashboardPage.tsx` | T8 |

### 修改文件（7 个）

| 文件 | Task | 变更内容 |
|------|------|---------|
| `backend/app/main.py` | T1 | 添加 lifespan + create_all |
| `backend/app/db/session.py` | T1 | 修复 check_db_health |
| `frontend/src/App.tsx` | T6, T7, T8 | 路由重构 + 守卫 + 引入页面 |
| `frontend/src/views/Editor/Editor.tsx` | T9 | 加载真实项目数据 |
| `frontend/src/views/Editor/Toolbar/Toolbar.tsx` | T9 | 接收 props |
| `frontend/src/views/Editor/Canvas/CanvasContainer.tsx` | T10 | 渲染节点树 |
| `frontend/src/views/Editor/Panel/Panel.tsx` | T10 | 显示节点详情 |

---

## 风险与注意事项

1. **Base 不共享**：`user/model.py` 和 `project/model.py` 各自定义了 `Base = declarative_base()`。`create_all` 需要分别调用两个 Base 的 metadata。这是临时方案，后续应统一为共享 Base。

2. **Login 使用 Form data**：后端 `router.py` 中 login 端点使用 `Form(...)` 而非 JSON body。前端必须发送 `application/x-www-form-urlencoded` 格式。

3. **密码长度不一致**：设计文档说 ≥ 6，但后端 schema 实际是 `min_length=8`。前端校验应与后端保持一致（≥ 8）。

4. **reactflow 重复安装**：`package.json` 中同时有 `@xyflow/react` (^12.10.2) 和 `reactflow` (^11.10.0)。本优先级不使用 React Flow，暂不处理，但后续需清理。

5. **react-router-dom 未显式安装**：`App.tsx` 和 `main.tsx` 使用了 `react-router-dom`，但 `package.json` 中未列出。可能是 transitive dependency，建议显式安装。

6. **后端 project.service 使用 `dict()` 而非 `model_dump()`**：`ProjectUpdate.dict(exclude_unset=True)` 是 Pydantic V1 语法。如果使用 Pydantic V2，应改为 `model_dump(exclude_unset=True)`。需确认项目实际使用的 Pydantic 版本。

---

## 验证清单（全流程）

- [ ] 启动后端 → 日志显示 `database_tables_created`
- [ ] `POST /api/v1/users/register` → 201
- [ ] 前端注册新用户 → 自动登录 → 跳转 Dashboard
- [ ] Dashboard 空状态 → 创建项目 → 卡片出现
- [ ] 点击项目卡片 → 进入编辑器 → 标题正确显示
- [ ] 空项目编辑器 → Canvas 显示空状态
- [ ] 创建大纲节点 → 节点出现在树中
- [ ] 点击节点 → Panel 显示详情
- [ ] 退出登录 → 跳转登录页
- [ ] 重新登录 → 恢复到 Dashboard
