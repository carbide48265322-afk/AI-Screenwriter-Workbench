# AI编剧工作台 — 开发环境搭建指南

**版本：** V1.0
**日期：** 2026-04-28
**状态：** 设计草案（待审批）
**配套文档：** 后端系统设计文档 V1.1、前端系统设计文档 V1.1、部署方案 V1.0

---

## 概述

在正式敲下第一行代码之前，搭建一个稳固、可复现且安全的开发环境是至关重要的。这不仅是"磨刀不误砍柴工"，更是为了避免未来 80% 因环境配置不当导致的"玄学"问题。

本指南将带你一步步完成开发前的所有准备工作，确保你的开发环境从一开始就是"生产就绪"的。

---

## 第一步：建立"契约"——初始化数据库与类型定义

不要等到写代码时才去想数据库字段。在开发开始前，先把整个项目的"骨架"和"数据契约"定义好，这是前后端并行开发的基础。

### 1.1 数据库 Schema（Alembic 唯一管理）

> **重要**：本项目使用 Alembic 作为唯一的数据库 schema 管理工具。**不要手动创建 `init.sql` 或直接在数据库中执行 DDL**，否则会与 Alembic 迁移产生冲突。

首次启动数据库容器后，通过 Alembic 初始化 schema：

```bash
# 启动数据库和缓存
docker compose up -d db redis

# 等待数据库就绪后执行迁移
docker compose run --rm backend alembic upgrade head
```

后续 schema 变更流程：

```bash
# 1. 修改 model.py（如 backend/app/modules/project/model.py）
# 2. 生成迁移脚本
docker compose exec backend alembic revision --autogenerate -m "描述变更内容"
# 3. 执行迁移
docker compose exec backend alembic upgrade head
```

### 1.2 Pydantic 模型先行（按模块拆分）

在后端每个模块中独立定义 Schema，与后端设计文档的模块化架构一致：

```
backend/app/modules/
├── user/
│   ├── model.py      # SQLAlchemy ORM 模型
│   └── schema.py     # Pydantic 请求/响应模型（UserCreate, UserResponse 等）
├── project/
│   ├── model.py      # Node, Project ORM 模型
│   └── schema.py     # ProjectCreate, NodeSchema, NodeTree 等
├── ai/
│   └── schema.py     # AIGenerateRequest, AITaskResponse 等
└── export/
    └── schema.py     # ExportRequest, ExportTaskResponse 等
```

这些 Pydantic 模型不仅是 API 的请求/响应验证器，更是数据结构的唯一真实来源。

### 1.3 TypeScript 类型同步

在前端 `frontend/src/types/` 目录下，创建与后端 Pydantic 模型完全对应的 TypeScript 接口：

```
frontend/src/types/
├── user.ts       # 对应后端 UserCreate, UserResponse
├── project.ts    # 对应后端 ProjectCreate, ProjectSchema
├── node.ts       # 对应后端 NodeSchema（含 type 枚举、content 联合类型）
├── ai.ts         # 对应后端 AIGenerateRequest, AITaskResponse
├── canvas.ts     # 画布状态类型（CanvasState, RFNode, RFEdge）
└── api.ts        # 通用 API 响应类型（ApiResponse<T>）
```

**为什么这样做？**

这定义了前后端通信的"契约"。一旦契约确立，前端开发者可以基于 TypeScript 接口编写 Mock 数据进行 UI 开发，而后端开发者则可以专注于实现业务逻辑，两者互不阻塞，极大提升协作效率。

---

## 第二步：搞定"通行证"——申请 API Key 与云服务账号

最搞心态的事情莫过于代码逻辑写完，却发现没有 API 密钥无法调用 AI 服务。因此，在开发前务必将所有"通行证"准备齐全。

### 2.1 阿里云百炼账号

1. 访问阿里云百炼控制台，开通服务并创建一个 API Key
2. 这是调用通义千问等大模型的凭证
3. 新注册账号通常会赠送一定额度的免费 Token，请确认已激活

### 2.2 阿里云 OSS（可选，第三阶段需要）

如果计划测试文件导出功能，可以预先创建一个 OSS Bucket，并获取 `AccessKeyId` 和 `AccessKeySecret`。

### 2.3 填入环境变量

将所有密钥和配置信息填入本地的 `.env.local` 文件（见第三步）。

---

## 第三步：配置"地基"——`.gitignore` 和环境变量模板

这是团队协作和代码安全的底线。防止将敏感信息泄露到代码仓库，并确保新加入的同事能快速拉起环境。

### 3.1 创建 `.gitignore`

在项目根目录创建 `.gitignore` 文件：

```gitignore
# ===== 环境变量文件（绝对不能提交）=====
.env
.env.local
.env.production
production.env

# ===== Python 相关 =====
__pycache__/
*.pyc
*.pyo
.venv/
venv/
*.egg-info/

# ===== Node.js 相关 =====
node_modules/
.pnpm-store/

# ===== 操作系统文件 =====
.DS_Store
Thumbs.db

# ===== 构建产物 =====
frontend/dist/
exports/

# ===== 数据库相关 =====
pgdata/
*.sql

# ===== 编辑器配置 =====
.vscode/
.idea/
```

### 3.2 创建 `.env.example`

将 `.env.local` 复制一份，命名为 `.env.example`，**删除所有真实密钥值**，只保留变量名和示例说明：

```bash
# .env.example — 提交到 Git 仓库，供团队成员参考

# ===== 数据库配置 =====
DB_USER=postgres
DB_PASSWORD=your_password_here
DATABASE_URL=postgresql+asyncpg://postgres:your_password_here@db:5432/screenwriter

# ===== Redis 配置 =====
REDIS_URL=redis://redis:6379/0

# ===== AI 配置 =====
# 可选值: mock / openai / aliyun
AI_PROVIDER=mock
OPENAI_API_KEY=在此填入你的API密钥

# ===== 安全配置 =====
SECRET_KEY=your_secret_key_here
```

> **关键区别**：开发环境中 `DATABASE_URL` 的 host 使用 `db`（Docker 服务名），而非 `localhost`。`localhost` 仅用于宿主机上的数据库工具（如 DBeaver、Navicat）直连容器端口。

### 3.3 API Key 安全隔离

后端 `config.py` 中的安全逻辑确保 mock 模式下不会加载真实 API Key：

```python
# backend/app/config.py
AI_PROVIDER: str = os.getenv("AI_PROVIDER", "mock")
OPENAI_API_KEY: str | None = None

if AI_PROVIDER != "mock":
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
    if not OPENAI_API_KEY:
        raise ValueError(f"AI_PROVIDER={AI_PROVIDER} requires OPENAI_API_KEY")
else:
    logger.warning("Running in MOCK mode - real API keys will NOT be loaded")
```

---

## 第四步：搭建"脚手架"——初始化项目目录结构

不要在一个空文件夹里直接写代码。先搭建好清晰、规范的项目结构。

### 4.1 后端脚手架

```bash
mkdir -p backend/app/modules/{user,project,ai,export}
mkdir -p backend/app/modules/ai/{prompts/generate_children,prompts/polish,prompts/translate,providers}
mkdir -p backend/app/modules/ai/tasks
mkdir -p backend/app/{core,db,migrations,tasks,utils}
mkdir -p backend/tests

# 创建 __init__.py
touch backend/app/__init__.py
touch backend/app/modules/__init__.py
touch backend/app/modules/{user,project,ai,export}/__init__.py
```

### 4.2 前端脚手架

```bash
# 使用 pnpm 创建 React + TypeScript 项目
pnpm create vite@latest frontend -- --template react-ts
cd frontend
pnpm install
```

### 4.3 根目录配置

将 `docker-compose.yml` 和 `.env.local` 放置在项目根目录。

### 4.4 环境验证

```bash
# 启动数据库和缓存，验证 Docker 环境正常
docker compose up -d db redis

# 检查容器状态
docker compose ps

# 检查数据库连接（应显示 "accepting connections"）
docker compose exec db pg_isready -U postgres
```

---

## 第五步：验证"通路"——Hello World 测试

在投入复杂业务逻辑之前，必须先跑通一个最小闭环，验证整个技术栈的连通性。

### 5.1 后端健康检查接口

在 `backend/app/main.py` 中：

```python
from fastapi import FastAPI

app = FastAPI(title="AI编剧工作台", version="0.1.0")

@app.get("/api/health")
def health_check():
    """健康检查接口，用于验证前后端通路"""
    return {"status": "ok", "message": "后端服务已启动"}
```

### 5.2 前端 Vite 代理配置

在 `frontend/vite.config.ts` 中配置代理（避免 CORS 问题）：

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/api/v1/ws': {
        target: 'ws://localhost:8000',
        ws: true,
      },
    },
  },
});
```

### 5.3 前端调用测试

在 `frontend/src/App.tsx` 中：

```typescript
useEffect(() => {
  // 通过 Vite 代理请求，无 CORS 问题
  fetch('/api/health')
    .then(res => res.json())
    .then(data => console.log('✅ 后端连通:', data))
    .catch(err => console.error('❌ 后端连接失败:', err));
}, []);
```

### 5.4 Celery Worker 验证

Celery 是核心组件（AI 生成、导出），必须验证其正常工作：

```bash
# 启动完整服务栈
docker compose up -d

# 检查 Celery Worker 是否正常连接 Redis
docker compose logs celery_worker | grep "ready"
# 应看到类似输出：celery@sw_celery ready.
```

### 5.5 联调测试

```bash
# 1. 启动所有服务
docker compose up -d

# 2. 启动前端开发服务器
cd frontend && pnpm dev

# 3. 打开浏览器访问 http://localhost:5173
# 4. 打开开发者工具 Console，应看到：
#    ✅ 后端连通: {status: "ok", message: "后端服务已启动"}
```

**这个简单的测试能一次性验证多个关键环节：**

- Docker 网络配置是否正确
- 端口映射是否生效
- Vite 代理是否正常转发
- 前后端跨域（CORS）问题是否已解决
- Celery Worker 是否正常连接 Redis

如果在这一步就卡住，后续编写再多的业务代码也毫无意义。

---

## 开工前检查清单

完成以上所有步骤后，逐一确认以下检查项：

### 基础环境

- [ ] **Docker 已安装**（`docker --version` 输出版本号）
- [ ] **pnpm 已安装**（`pnpm --version` 输出版本号）
- [ ] **Python 3.11+ 已安装**（`python --version` 输出版本号）

### 项目结构

- [ ] **项目目录结构已创建**（`backend/`, `frontend/`, `docker-compose.yml`）
- [ ] **后端模块目录已初始化**（`modules/user`, `project`, `ai`, `export`）
- [ ] **前端项目已初始化**（`pnpm create vite` 已执行）

### 数据库

- [ ] **数据库容器可成功启动**（`docker compose up -d db` 无报错）
- [ ] **Alembic 迁移可正常执行**（`alembic upgrade head` 无报错）

### 服务连通

- [ ] **Redis 容器可成功启动**（`docker compose up -d redis` 无报错）
- [ ] **Celery Worker 已启动并连接 Redis**（日志显示 `ready`）
- [ ] **Hello World 测试已通过**（前端 Console 输出 `✅ 后端连通`）

### 安全配置

- [ ] **API 密钥已申请并配置**（阿里云百炼 Key 已填入 `.env.local`）
- [ ] **`.gitignore` 已配置**（`.env` 文件不会被提交到 Git）
- [ ] **`.env.example` 已创建**（不含真实密钥，已提交到 Git）

---

全部通过后，你就可以安心地开始编写业务代码了。此时，你的开发环境是**稳固、安全且经过验证**的，为后续的高效开发打下了坚实的基础。
