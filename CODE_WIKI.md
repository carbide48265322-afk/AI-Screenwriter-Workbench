# AI 编剧工作台 - Code Wiki 文档

## 目录
1. [项目概述](#项目概述)
2. [技术栈](#技术栈)
3. [整体架构](#整体架构)
4. [后端模块详细说明](#后端模块详细说明)
5. [前端模块详细说明](#前端模块详细说明)
6. [数据模型](#数据模型)
7. [API 接口说明](#api-接口说明)
8. [运行方式](#运行方式)
9. [开发指南](#开发指南)

---

## 项目概述

### 产品定位
AI 编剧工作台是一款基于无限画布的 AI 辅助编剧工具，通过结构化流程，帮助短剧/漫剧创作者从灵感快速生成可交付下游制作的结构化分镜脚本。

### 核心价值
- **结构化创作**：引导用户遵循"七层漏斗"模型（大纲→分幕→分集→剧本→分镜），将模糊灵感转化为工业级剧本
- **可视化编排**：以无限画布和节点形式呈现故事结构，支持拖拽、增删、重组，直观把控剧情节奏
- **AI 智能辅助**：AI 作为"编剧助理"，负责根据上层内容生成下层草稿、润色文字，并自动翻译为下游可用的提示词
- **下游友好交付**：最终产出标准化的、结构化的工程包（包含人物表、场景表、分镜脚本），可直接交付给下游 AI 制作团队

### 项目目录结构

```
AI-Screenwriter-Workbench/
├── backend/                    # 后端服务
│   ├── app/                   # 主应用目录
│   │   ├── core/              # 核心模块（认证、中间件）
│   │   ├── db/                # 数据库相关
│   │   ├── modules/           # 业务模块
│   │   ├── tasks/             # 异步任务
│   │   ├── config.py          # 配置管理
│   │   └── main.py            # FastAPI 入口
│   ├── Dockerfile             # 后端容器化配置
│   └── requirements.txt       # Python 依赖
├── frontend/                  # 前端应用
│   ├── src/                   # 源代码目录
│   │   ├── components/        # 通用组件
│   │   ├── views/             # 页面视图
│   │   ├── App.tsx            # 主应用组件
│   │   └── main.tsx           # 入口文件
│   ├── package.json           # 前端依赖
│   └── vite.config.ts         # Vite 配置
├── docs/                      # 文档目录
├── docker-compose.yml         # Docker Compose 配置
├── nginx.conf                 # Nginx 配置
└── 产品需求文档 (PRD).md     # 产品需求文档
```

---

## 技术栈

### 后端技术栈

| 类别 | 技术选型 | 版本 | 说明 |
|------|---------|------|------|
| Web 框架 | FastAPI | 0.110.0 | 异步性能优秀，自动生成 API 文档 |
| ASGI 服务器 | Uvicorn | 0.27.1 | 支持标准和WebSocket |
| ORM | SQLAlchemy | 2.0.25 | 支持异步操作 |
| 数据库 | PostgreSQL | 15+ | 支持 JSONB 类型，适合存储异构数据 |
| 数据库迁移 | Alembic | 1.13.1 | SQLAlchemy 官方迁移工具 |
| 异步任务队列 | Celery | 5.3.6 | 支持分布式任务调度 |
| 消息代理/缓存 | Redis | 7+ | 作为 Celery Broker 和缓存 |
| 认证 | Python-JOSE | 3.3.0 | JWT 认证 |
| 密码哈希 | Passlib | 1.7.4 | 支持 bcrypt 算法 |
| 参数验证 | Pydantic | 2.5.3 | FastAPI 原生集成 |
| AI 集成 | OpenAI | 1.12.0 | 支持调用 OpenAI 或兼容 API |
| 模板引擎 | Jinja2 | 3.1.3 | 用于渲染 AI 提示词模板 |
| PDF 生成 | WeasyPrint | 61.2 | 支持 CSS 渲染 PDF |
| Excel 生成 | OpenPyXL | 3.1.2 | 纯 Python 实现，无系统依赖 |
| 日志 | Structlog | 24.1.0 | 结构化日志记录 |

### 前端技术栈

| 类别 | 技术选型 | 版本 | 说明 |
|------|---------|------|------|
| 核心框架 | React | 19.0.0 | 最新稳定版本 |
| 状态管理 | Zustand | 5.0.0 | 轻量级状态管理 |
| 画布库 | React Flow / XYFlow | 12.10.2 | 专业节点图和无限画布库 |
| UI 工具库 | Tailwind CSS | 3.4.0 | 实用优先的 CSS 框架 |
| 数据获取 | TanStack Query | 5.0.0 | 强大的数据获取和缓存管理 |
| 虚拟滚动 | @tanstack/react-virtual | 3.0.0 | 优化长列表渲染 |
| 拖拽库 | @dnd-kit/core | 6.0.0 | 轻量级现代拖拽库 |
| 路由 | React Router DOM | - | 单页应用路由管理 |
| HTTP 客户端 | Axios | 1.7.0 | 支持拦截器的 HTTP 客户端 |
| 构建工具 | Vite | 6.0.0 | 极速开发体验和热更新 |
| 类型检查 | TypeScript | 5.6.0 | 静态类型安全 |
| 错误边界 | react-error-boundary | 5.0.0 | 组件级错误捕获 |
| 不可变数据 | Immer | 10.0.0 | 简化状态更新 |
| 日期处理 | date-fns | 4.0.0 | 现代化日期工具库 |

### 基础设施

| 技术 | 说明 |
|------|------|
| Docker | 容器化部署，环境一致性 |
| Docker Compose | 多容器编排 |
| Nginx | 反向代理和静态资源服务 |

---

## 整体架构

### 系统架构图

```
┌─────────────────┐
│   前端应用      │
│  (React + Vite) │
└────────┬────────┘
         │ HTTP/WebSocket
         ▼
┌─────────────────────────────────────────────────┐
│              FastAPI 后端                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐      │
│  │ 用户模块  │  │ 项目模块  │  │ AI 模块  │      │
│  └──────────┘  └──────────┘  └──────────┘      │
│  ┌──────────┐  ┌──────────┐                    │
│  │ 导出模块  │  │WebSocket │                    │
│  └──────────┘  └──────────┘                    │
└─────────────────┬───────────────────────────────┘
                  │
         ┌────────┴────────┐
         │                 │
         ▼                 ▼
    ┌─────────┐      ┌──────────┐
    │PostgreSQL│      │  Redis   │
    │  数据库  │      │  消息队列 │
    └─────────┘      └──────────┘
         │                 │
         └────────┬────────┘
                  │
         ┌────────▼────────┐
         │   Celery  Worker│
         │  (异步任务处理)  │
         └─────────────────┘
```

### 模块职责说明

| 模块 | 职责 | 对应 PRD 功能 |
|------|------|--------------|
| **用户模块** | 用户注册、登录、JWT 签发/验证、用户信息管理 | 基础用户系统 |
| **项目模块** | 项目 CRUD、节点树 CRUD、资源池管理、画布状态持久化 | 无限画布与节点系统、资源池系统 |
| **AI 模块** | 接收 AI 任务请求、选择 Provider、管理 Prompt 模板、异步执行并回填结果 | AI 智能辅助 |
| **导出模块** | 组装项目数据、生成 JSON/PDF/Excel 工程包 | 项目交付 |

### 依赖关系

```
用户模块 ←────── 项目模块 ←────── AI 模块
    ↑                  ↑
    │                  └────── 导出模块
    │
    └─────────────────────────┘
```

- **用户模块**：无外部依赖，被所有模块依赖（认证）
- **项目模块**：依赖用户模块（用户身份），被 AI 模块和导出模块依赖
- **AI 模块**：依赖项目模块（读写节点数据），依赖 AI Provider 抽象层
- **导出模块**：依赖项目模块（读取项目全量数据）

---

## 后端模块详细说明

### 1. 应用入口模块

#### main.py
**路径**: `backend/app/main.py`

**功能**: FastAPI 应用入口文件，负责初始化应用、配置中间件、注册路由。

**关键内容**:
- 初始化 FastAPI 应用，配置文档路径（开发环境）
- 配置 CORS 中间件
- 配置可信主机中间件
- 注册用户、项目、AI、导出等模块路由
- 提供健康检查接口 `/api/health`

**核心代码**:
```python
app = FastAPI(
    title="AI编剧工作台",
    description="基于无限画布的AI辅助编剧工具",
    version="0.1.0",
)
# 注册路由
app.include_router(user_router, prefix="/api/v1/users", tags=["users"])
app.include_router(project_router, prefix="/api/v1/projects", tags=["projects"])
app.include_router(ai_router, prefix="/api/v1/ai", tags=["ai"])
app.include_router(export_router, prefix="/api/v1/export", tags=["export"])
```

#### config.py
**路径**: `backend/app/config.py`

**功能**: 应用配置管理，使用 Pydantic Settings 从环境变量加载配置。

**配置项**:
- 环境配置（ENVIRONMENT, DEBUG）
- 数据库配置（DATABASE_URL）
- Redis 配置（REDIS_URL）
- 安全配置（SECRET_KEY, ALGORITHM, 令牌过期时间）
- CORS 配置（ALLOWED_HOSTS）
- AI 配置（AI_PROVIDER, OPENAI_API_KEY）
- 日志配置（LOG_LEVEL）

### 2. 核心模块 (core)

#### auth.py
**路径**: `backend/app/core/auth.py`

**功能**: JWT 认证相关工具函数，包括：
- 密码哈希与验证
- 创建访问令牌和刷新令牌
- 验证令牌
- 获取当前用户

#### middleware.py
**路径**: `backend/app/core/middleware.py`

**功能**: 自定义中间件，包括：
- 请求日志记录
- 链路追踪 ID 生成
- 响应时间统计

### 3. 数据库模块 (db)

#### session.py
**路径**: `backend/app/db/session.py`

**功能**: 数据库会话管理，提供异步数据库连接池。

#### migrations/
**目录**: `backend/app/db/migrations/`

**功能**: Alembic 数据库迁移文件目录。

### 4. 业务模块 (modules)

#### 用户模块 (user)
**目录**: `backend/app/modules/user/`

**文件结构**:
- `model.py` - 用户数据模型
- `schema.py` - 用户相关的 Pydantic 模式
- `service.py` - 用户业务逻辑
- `router.py` - 用户 API 路由

**主要功能**:
- 用户注册
- 用户登录（返回 JWT 令牌）
- 刷新访问令牌
- 获取/更新当前用户信息

**数据模型** (User):
```python
class User(Base):
    id = Column(UUID, primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False)
    username = Column(String(100), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    avatar_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
```

#### 项目模块 (project)
**目录**: `backend/app/modules/project/`

**文件结构**:
- `model.py` - 项目、节点、节点资源数据模型
- `schema.py` - 项目相关的 Pydantic 模式
- `service.py` - 项目业务逻辑
- `router.py` - 项目 API 路由

**数据模型**:

1. **Project** - 项目模型
   - 存储项目基本信息（标题、描述、状态）
   - 存储画布状态（canvas_state JSONB）
   - 关联用户和节点

2. **Node** - 节点模型（核心表）
   - 通用节点表，支持多种节点类型（outline, act, episode, script, shot, character, scene）
   - 自关联实现树形结构
   - content JSONB 字段存储不同类型的异构数据
   - 支持乐观锁（version 字段）
   - 支持 AI 生成状态（ai_status 字段）

3. **NodeResource** - 节点资源关联表
   - 关联剧本/分镜节点与人物/场景资源
   - 确保唯一性约束

**核心 API 端点**:
```
POST   /api/v1/projects          # 创建项目
GET    /api/v1/projects          # 获取用户项目列表
GET    /api/v1/projects/{id}     # 获取项目详情
PUT    /api/v1/projects/{id}     # 更新项目
DELETE /api/v1/projects/{id}     # 删除项目

POST   /api/v1/projects/{id}/nodes    # 创建节点
GET    /api/v1/projects/{id}/nodes    # 获取节点树
PUT    /api/v1/projects/{id}/nodes/{node_id}  # 更新节点
DELETE /api/v1/projects/{id}/nodes/{node_id}  # 删除节点

PUT    /api/v1/projects/{id}/canvas   # 保存画布状态
```

**节点类型** (NodeType 枚举):
- `outline` - 大纲
- `act` - 分幕
- `episode` - 分集
- `script` - 剧本
- `shot` - 分镜
- `character` - 人物卡片
- `scene` - 场景卡片

#### AI 模块 (ai)
**目录**: `backend/app/modules/ai/`

**文件结构**:
- `router.py` - AI API 路由

**主要功能**:
- 接收 AI 生成任务请求
- 创建任务记录
- 投递 Celery 异步任务
- 查询任务状态

**核心 API 端点**:
```
POST /api/v1/ai/generate          # 提交 AI 生成任务
GET  /api/v1/ai/tasks/{task_id}   # 查询任务状态
```

#### 导出模块 (export)
**目录**: `backend/app/modules/export/`

**文件结构**:
- `router.py` - 导出 API 路由

**主要功能**:
- 提交项目导出任务（JSON/PDF/Excel）
- 下载导出文件

**核心 API 端点**:
```
POST /api/v1/export/projects/{project_id}  # 提交导出任务
GET  /api/v1/export/{task_id}/download      # 下载导出文件
```

### 5. 异步任务模块 (tasks)

**目录**: `backend/app/tasks/`

**文件结构**:
- `celery_worker.py` - Celery 配置和应用初始化
- `generate_tasks.py` - AI 生成相关的异步任务
- `export_tasks.py` - 导出相关的异步任务

**Celery 任务流程** (以 AI 生成为例):
1. 接收任务请求
2. 更新任务状态为 running
3. 调用 Context Builder 组装上下文
4. 使用 Prompt Template Engine 渲染模板
5. 调用 AI Provider 获取结果
6. 解析结果，批量创建子节点
7. 更新任务状态为 success
8. 通过 WebSocket 推送完成通知

---

## 前端模块详细说明

### 1. 应用入口

#### main.tsx
**路径**: `frontend/src/main.tsx`

**功能**: React 应用入口，初始化 QueryClient、BrowserRouter 和根组件。

**核心代码**:
```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
)
```

#### App.tsx
**路径**: `frontend/src/App.tsx`

**功能**: 主应用组件，配置路由和错误边界。

**核心功能**:
- 测试后端连通性
- 配置 ErrorBoundary
- 配置路由（首页和项目页）
- 显示离线状态指示器

### 2. 通用组件 (components)

#### ErrorFallback.tsx
**路径**: `frontend/src/components/ErrorFallback.tsx`

**功能**: 错误边界的降级 UI 组件，显示友好的错误信息。

#### OfflineIndicator.tsx
**路径**: `frontend/src/components/OfflineIndicator.tsx`

**功能**: 检测网络状态，离线时显示提示条。

### 3. 页面视图 (views)

#### Editor 页面
**目录**: `frontend/src/views/Editor/`

**文件结构**:
- `Editor.tsx` - 编辑器主页面
- `Canvas/CanvasContainer.tsx` - 无限画布容器
- `Sidebar/Sidebar.tsx` - 左侧边栏（资源池、大纲树）
- `Panel/Panel.tsx` - 右侧属性面板
- `Toolbar/Toolbar.tsx` - 顶部工具栏

**Editor.tsx 布局**:
```typescript
<div className="h-screen flex flex-col bg-gray-100">
  <Toolbar />
  <div className="flex-1 flex overflow-hidden">
    <Sidebar />
    <div className="flex-1 relative">
      <CanvasContainer />
    </div>
    <Panel />
  </div>
</div>
```

**CanvasContainer.tsx**:
当前为占位页面，未来将集成 React Flow 实现无限画布功能。

---

## 数据模型

### 核心数据表设计

#### 1. users 表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| email | VARCHAR(255) UNIQUE | 登录邮箱 |
| username | VARCHAR(100) | 用户名 |
| hashed_password | VARCHAR(255) | bcrypt 哈希密码 |
| avatar_url | VARCHAR(500) | 头像（可选） |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

#### 2. projects 表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| owner_id | UUID (FK) | 项目拥有者 ID |
| title | VARCHAR(200) | 项目名称 |
| description | TEXT | 项目简介 |
| canvas_state | JSONB | 画布状态（视口、节点位置、连线） |
| status | VARCHAR(20) | 项目状态（draft/in_progress/completed） |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

**canvas_state JSONB 结构示例**:
```json
{
  "viewport": {"x": 0, "y": 0, "zoom": 1.0},
  "node_positions": {
    "node-uuid-1": {"x": 100, "y": 200},
    "node-uuid-2": {"x": 350, "y": 200}
  },
  "connections": [
    {"id": "conn-uuid-1", "source": "node-uuid-1", "target": "node-uuid-2", "label": "伏笔"}
  ]
}
```

#### 3. nodes 表（核心表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| project_id | UUID (FK) | 所属项目 ID |
| parent_id | UUID (FK, nullable) | 父节点 ID（根节点为 NULL） |
| type | VARCHAR(30) | 节点类型（outline/act/episode/script/shot/character/scene） |
| title | VARCHAR(300) | 节点标题 |
| sort_order | INTEGER | 同级排序序号 |
| content | JSONB | 按类型存储不同的结构化数据 |
| meta | JSONB | 系统技术数据（坐标、AI 参数等） |
| version | INTEGER | 乐观锁版本号 |
| ai_status | VARCHAR(20) | AI 生成状态（none/pending/generating/done/failed） |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

**不同节点类型的 content JSONB 结构**:

1. **outline** (大纲):
```json
{
  "summary": "故事概要",
  "theme": "主题"
}
```

2. **act** (分幕):
```json
{
  "summary": "分幕概要",
  "act_number": 1
}
```

3. **episode** (分集):
```json
{
  "episode_number": 1,
  "summary": "分集概要",
  "key_events": ["关键事件1", "关键事件2"]
}
```

4. **script** (剧本):
```json
{
  "text": "剧本文本",
  "dialogues": [],
  "scene_description": "场景描述"
}
```

5. **shot** (分镜):
```json
{
  "shot_number": 1,
  "description": "分镜描述",
  "camera": "镜头角度",
  "duration": 3,
  "english_prompt": "AI 生成的英文提示词"
}
```

6. **character** (人物卡片):
```json
{
  "name": "人物姓名",
  "role": "角色定位",
  "age": 25,
  "appearance": "外貌描述",
  "personality": "性格特点"
}
```

7. **scene** (场景卡片):
```json
{
  "name": "场景名称",
  "type": "interior",
  "description": "环境描述"
}
```

#### 4. node_resources 表（关联表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| node_id | UUID (FK) | 剧本/分镜节点 ID |
| resource_id | UUID (FK) | 人物/场景资源节点 ID |
| resource_type | VARCHAR(20) | 资源类型（character/scene） |
| created_at | TIMESTAMP | 关联时间 |

**唯一约束**: UNIQUE(node_id, resource_id) - 避免重复关联

---

## API 接口说明

### API 基础信息
- **基路径**: `/api/v1`
- **认证方式**: Bearer Token (JWT)
- **响应格式**: 统一 `{ code, message, data }` 格式

### 1. 用户模块 API

#### 注册用户
```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "username": "username",
  "password": "password"
}
```

#### 用户登录
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password"
}

Response:
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": { "id": "...", "email": "...", "username": "..." }
}
```

#### 刷新令牌
```http
POST /api/v1/auth/refresh
Content-Type: application/json
Authorization: Bearer <refresh_token>

Response:
{
  "access_token": "new_access_token",
  "token_type": "bearer"
}
```

#### 获取当前用户
```http
GET /api/v1/users/me
Authorization: Bearer <access_token>

Response:
{
  "id": "uuid",
  "email": "user@example.com",
  "username": "username",
  "avatar_url": null,
  "created_at": "2024-01-01T00:00:00Z"
}
```

### 2. 项目模块 API

#### 创建项目
```http
POST /api/v1/projects
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "title": "我的短剧项目",
  "description": "项目描述"
}
```

#### 获取项目列表
```http
GET /api/v1/projects?skip=0&limit=100
Authorization: Bearer <access_token>
```

#### 获取项目详情
```http
GET /api/v1/projects/{project_id}
Authorization: Bearer <access_token>
```

#### 更新项目
```http
PUT /api/v1/projects/{project_id}
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "title": "更新的标题",
  "description": "更新的描述",
  "status": "in_progress"
}
```

#### 删除项目
```http
DELETE /api/v1/projects/{project_id}
Authorization: Bearer <access_token>
```

#### 创建节点
```http
POST /api/v1/projects/{project_id}/nodes
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "parent_id": null,
  "type": "outline",
  "title": "故事大纲",
  "content": {
    "summary": "这是一个关于...的故事",
    "theme": "成长与友谊"
  }
}
```

#### 获取项目节点树
```http
GET /api/v1/projects/{project_id}/nodes
Authorization: Bearer <access_token>
```

#### 更新节点
```http
PUT /api/v1/projects/{project_id}/nodes/{node_id}
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "title": "更新的标题",
  "content": {},
  "version": 1  // 乐观锁版本号
}
```

#### 删除节点
```http
DELETE /api/v1/projects/{project_id}/nodes/{node_id}
Authorization: Bearer <access_token>
```

#### 保存画布状态
```http
PUT /api/v1/projects/{project_id}/canvas
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "viewport": {"x": 0, "y": 0, "zoom": 1.0},
  "node_positions": {},
  "connections": []
}
```

### 3. AI 模块 API

#### 提交 AI 生成任务
```http
POST /api/v1/ai/generate
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "project_id": "uuid",
  "node_id": "uuid",
  "action": "generate_children",
  "params": {
    "child_type": "act",
    "count": 3
  }
}

Response:
{
  "task_id": "uuid",
  "status": "pending"
}
```

#### 查询任务状态
```http
GET /api/v1/ai/tasks/{task_id}
Authorization: Bearer <access_token>

Response:
{
  "task_id": "uuid",
  "status": "success",
  "result": {}
}
```

### 4. 导出模块 API

#### 提交导出任务
```http
POST /api/v1/export/projects/{project_id}
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "format": "json"  // json, pdf, excel
}

Response:
{
  "task_id": "uuid",
  "status": "pending"
}
```

#### 下载导出文件
```http
GET /api/v1/export/{task_id}/download
Authorization: Bearer <access_token>

Response: File download (Blob)
```

### 5. WebSocket 接口

#### 连接项目 WebSocket
```
WS /api/v1/ws/projects/{project_id}
```

#### 服务端推送消息类型
1. **ai_task_progress** - AI 任务进度更新
```json
{
  "type": "ai_task_progress",
  "task_id": "uuid",
  "progress": 0.6,
  "message": "正在生成第 6 集..."
}
```

2. **ai_task_update** - AI 任务完成/失败
```json
{
  "type": "ai_task_update",
  "task_id": "uuid",
  "status": "success",
  "node_id": "uuid"
}
```

3. **export_done** - 导出完成
```json
{
  "type": "export_done",
  "task_id": "uuid",
  "download_url": "/api/v1/export/{task_id}/download"
}
```

---

## 运行方式

### 开发环境运行（Docker Compose）

#### 前置要求
- Docker 20.10+
- Docker Compose 2.0+

#### 步骤

1. **克隆项目**
```bash
git clone <repository-url>
cd AI-Screenwriter-Workbench
```

2. **启动所有服务**
```bash
docker-compose up -d
```

3. **查看服务状态**
```bash
docker-compose ps
```

4. **访问应用**
- 前端应用: http://localhost
- 后端 API: http://localhost:8000
- API 文档: http://localhost:8000/docs (开发环境)
- PostgreSQL: localhost:5432
- Redis: localhost:6380

5. **查看日志**
```bash
# 查看所有服务日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f backend
docker-compose logs -f celery_worker
```

6. **停止服务**
```bash
docker-compose down

# 停止并删除数据卷（谨慎使用）
docker-compose down -v
```

### 本地开发运行（不使用 Docker）

#### 后端本地运行

1. **进入后端目录**
```bash
cd backend
```

2. **创建虚拟环境**
```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# 或
venv\Scripts\activate  # Windows
```

3. **安装依赖**
```bash
pip install -r requirements.txt
```

4. **配置环境变量**
创建 `.env` 文件:
```env
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/screenwriter
REDIS_URL=redis://localhost:6379/0
SECRET_KEY=your-secret-key-here
AI_PROVIDER=mock
```

5. **确保 PostgreSQL 和 Redis 正在运行**

6. **启动 FastAPI 应用**
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### 前端本地运行

1. **进入前端目录**
```bash
cd frontend
```

2. **安装依赖**
```bash
npm install
# 或
pnpm install
```

3. **启动开发服务器**
```bash
npm run dev
# 或
pnpm dev
```

4. **访问应用**
- 前端应用: http://localhost:5173

---

## 开发指南

### 后端开发规范

#### 代码结构
- 每个业务模块遵循: `router.py` → `service.py` → `model.py` + `schema.py` 结构
- 路由层仅负责接收请求、验证参数、调用服务层
- 服务层包含业务逻辑，与数据访问层交互
- 模型层定义数据结构

#### 日志规范
使用 Structlog 进行结构化日志记录:
```python
import structlog
logger = structlog.get_logger()

logger.info("action_performed", user_id=str(user.id), project_id=str(project.id))
```

#### 错误处理
- 自定义异常继承自适当的基类
- 使用 FastAPI 的 HTTPException 返回标准错误响应
- 所有异常都应记录日志

### 前端开发规范

#### 组件结构
- 纯 UI 组件放在 `components/` 目录
- 页面组件放在 `views/` 目录
- 自定义 hooks 放在 `hooks/` 目录
- 状态管理放在 `store/` 目录

#### TypeScript 类型
- 所有类型定义放在 `types/` 目录
- 类型与后端 Pydantic Schema 严格对齐
- 使用 discriminated union 处理不同类型的异构数据

#### 状态管理
- 使用 Zustand 管理全局状态
- 使用 TanStack Query 管理服务器状态
- 使用 Immer 简化不可变更新

#### Git 提交规范
- feat: 新功能
- fix: 修复 bug
- docs: 文档更新
- style: 代码格式调整
- refactor: 重构
- test: 测试相关
- chore: 构建/工具链相关

### 数据库迁移

#### 创建新迁移
```bash
cd backend
alembic revision --autogenerate -m "描述迁移内容"
```

#### 应用迁移
```bash
alembic upgrade head
```

#### 回滚迁移
```bash
alembic downgrade -1  # 回滚一个版本
```

---

## 附录

### 相关文档
- [产品需求文档 (PRD)](./产品需求文档 (PRD).md)
- [后端系统设计文档](./AI辅助编剧工作台_后端系统设计文档.md)
- [前端系统设计文档](./AI辅助编剧工作台_前端系统设计文档.md)
- [开发环境搭建指南](./AI辅助编剧工作台_开发环境搭建指南.md)
- [部署方案](./AI辅助编剧工作台_部署方案.md)

### 常见问题

**Q: 如何切换 AI Provider?**
A: 修改环境变量 `AI_PROVIDER` 为 `mock`、`openai` 或 `aliyun`，并配置相应的 API Key。

**Q: 前端如何与后端在 Docker 环境中通信?**
A: 使用 Nginx 作为反向代理，前端请求 `/api/*` 路径会被转发到后端服务。

**Q: 如何重置数据库?**
A: 使用 `docker-compose down -v` 删除数据卷，然后重新启动服务。
