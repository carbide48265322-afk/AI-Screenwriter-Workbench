# AI编剧工作台部署方案

**版本：** V1.0
**日期：** 2026-04-28
**状态：** 设计草案（待审批）
**配套文档：** 后端系统设计文档 V1.1、前端系统设计文档 V1.1

---

## 一、总体架构设计

### 1.1 架构概览

本方案采用"本地开发-云端生产"双态运行模式，确保开发环境与生产环境的一致性，同时实现无缝迁移。

```
开发态（Local）：所有非AI服务跑在本地Docker，AI调用云端API
生产态（Cloud）：一键迁移至阿里云ECS/Docker，仅需修改数据库连接字符串
```

### 1.2 技术栈选型

| 组件 | 选型 | 版本 |
| ------ |------ |------ |
| 前端 | React 19 + Vite | 19.0 |
| 后端 | FastAPI + Python | 3.11 |
| 数据库 | PostgreSQL | 16 |
| 缓存 | Redis | 7 |
| 容器化 | Docker Compose | V2 |
| 部署平台 | 阿里云ECS | Ubuntu 24.04 |

---

## 二、本地开发环境部署

### 2.1 环境准备

| 组件 | 版本/选型 | 说明 |
|------|----------|------|
| OS | macOS / Windows / Linux | 2026年主流开发机 |
| Docker | Docker Desktop 4.0+ | 核心容器化工具 |
| IDE | VS Code / JetBrains | 配合 Docker 插件 |
| Node.js | 20.x (LTS) | 前端构建基础 |
| Python | 3.11+ | 后端运行时 |

```bash
# Linux 安装 Docker
sudo apt update
sudo apt install docker.io docker-compose git curl -y
sudo systemctl start docker
sudo systemctl enable docker
```

### 2.2 项目目录结构

```
screenwriter-pro/
├── backend/               # 后端代码 (FastAPI)
│   ├── Dockerfile         # Python运行时镜像
│   ├── requirements.txt
│   └── app/
├── frontend/              # 前端代码 (React 19)
│   ├── Dockerfile         # Nginx静态服务镜像（生产用）
│   ├── vite.config.ts
│   └── src/
├── docker-compose.yml     # 核心一键启动配置
├── .env.local             # 本地环境变量（不提交到Git）
├── .env.example           # 环境变量模板（提交到Git）
├── nginx.conf             # 反向代理配置（生产用）
└── .gitignore             # 安全：排除 .env.local、production.env
```

### 2.3 核心配置文件

#### docker-compose.yml（开发环境）

```yaml
volumes:
  postgres_data:

services:
  # --- 数据库服务 (PostgreSQL 16) ---
  db:
    image: postgres:16-alpine
    container_name: sw_db
    environment:
      POSTGRES_DB: screenwriter
      POSTGRES_USER: ${DB_USER:-postgres}
      POSTGRES_PASSWORD: ${DB_PASSWORD:-devpassword}
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USER:-postgres}"]
      interval: 10s
      timeout: 5s
      retries: 5

  # --- 缓存服务 (Redis) ---
  redis:
    image: redis:7-alpine
    container_name: sw_redis
    ports:
      - "6379:6379"

  # --- 后端 API 服务 ---
  backend:
    build: ./backend
    container_name: sw_backend
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
    volumes:
      - ./backend:/app
    ports:
      - "8000:8000"
    environment:
      DATABASE_URL: postgresql+asyncpg://${DB_USER:-postgres}:${DB_PASSWORD:-devpassword}@db:5432/screenwriter
      REDIS_URL: redis://redis:6379/0
      AI_PROVIDER: ${AI_PROVIDER:-mock}
      OPENAI_API_KEY: ${OPENAI_API_KEY:-}
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_started

  # --- Celery 异步任务 Worker ---
  celery_worker:
    build: ./backend
    container_name: sw_celery
    command: celery -A app.tasks.celery_worker worker -l info
    volumes:
      - ./backend:/app
    environment:
      DATABASE_URL: postgresql+asyncpg://${DB_USER:-postgres}:${DB_PASSWORD:-devpassword}@db:5432/screenwriter
      REDIS_URL: redis://redis:6379/0
      AI_PROVIDER: ${AI_PROVIDER:-mock}
      OPENAI_API_KEY: ${OPENAI_API_KEY:-}
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_started
```

> **注意**：使用 Docker Compose V2 语法（无 `version` 字段）。所有命令使用 `docker compose`（空格）而非 `docker-compose`（连字符）。

#### .env.example（提交到 Git 的模板）

```bash
# 数据库配置
DB_USER=postgres
DB_PASSWORD=your_password_here
DATABASE_URL=postgresql+asyncpg://postgres:your_password_here@localhost:5432/screenwriter

# Redis配置
REDIS_URL=redis://localhost:6379/0

# AI配置
AI_PROVIDER=mock
OPENAI_API_KEY=

# 安全配置
SECRET_KEY=your_secret_key_here
```

#### .env.local（本地开发，不提交到 Git）

```bash
# 数据库配置
DB_USER=postgres
DB_PASSWORD=securepassword123
DATABASE_URL=postgresql+asyncpg://postgres:securepassword123@localhost:5432/screenwriter

# Redis配置
REDIS_URL=redis://localhost:6379/0

# AI配置（填入你的 API Key）
AI_PROVIDER=aliyun
OPENAI_API_KEY=sk-xxxxx

# 安全配置
SECRET_KEY=your_local_dev_secret_key
```

#### vite.config.ts（前端开发代理配置）

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // 后端 API 代理
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      // WebSocket 代理（关键！）
      '/api/v1/ws': {
        target: 'ws://localhost:8000',
        ws: true,
      },
    },
  },
});
```

### 2.4 启动流程

#### 第一次启动

```bash
# 1. 启动数据库和缓存
docker compose up -d db redis

# 2. 等待数据库就绪后执行迁移（Alembic 是唯一的 schema 管理方式）
docker compose run --rm backend alembic upgrade head

# 3. 启动完整服务栈
docker compose up -d

# 4. 前端本地启动（推荐本地运行，热更新更快）
cd frontend
pnpm install
pnpm dev  # 访问 http://localhost:5173
```

#### 日常开发启动

```bash
# 启动所有服务
docker compose up -d

# 查看日志
docker compose logs -f

# 查看特定服务日志
docker compose logs -f backend celery_worker
```

#### 数据库 Schema 变更

```bash
# 生成迁移脚本（在后端代码中修改 model.py 后执行）
docker compose exec backend alembic revision --autogenerate -m "描述变更内容"

# 执行迁移
docker compose exec backend alembic upgrade head
```

---

## 三、云端生产部署方案

### 3.1 基础设施配置

#### 阿里云资源选型

| 服务 | 规格 | 说明 |
|------|------|------|
| ECS实例 | ecs.c8.large (2核4G) 或 ecs.g8i.large (2核8G) | Ubuntu 24.04 LTS |
| RDS数据库 | PostgreSQL 16 高可用版 | 1核2G基础版 |
| 云Redis | 标准版 | 512MB性能增强 |
| 对象存储 | OSS | 标准存储，存放导出文件和用户素材 |

#### 成本估算

| 项目 | 费用(元/月) | 备注 |
|------|------------|------|
| ECS实例 | 350 | 包年包月更优惠 |
| RDS数据库 | 280 | 基础版，含自动备份 |
| 云Redis | 120 | 512MB |
| OSS流量 | 20 | 按量付费 |
| LLM Token | 0-200 | 按用户用量，建议设置限额 |
| **总计** | **770-970** | MVP阶段完全可控 |

### 3.2 生产环境配置

#### production.env（生产环境变量，不提交到 Git）

```bash
# 数据库配置（指向RDS内网地址）
DATABASE_URL=postgresql+asyncpg://prod_user:prod_password@rds-xxxx.pg.rds.aliyuncs.com:5432/screenwriter_prod

# Redis配置（指向云Redis内网地址）
REDIS_URL=redis://:redis_password@rds-xxxx.redis.rds.aliyuncs.com:6379/0

# AI配置
AI_PROVIDER=aliyun
OPENAI_API_KEY=your_prod_api_key

# 安全配置
SECRET_KEY=your_prod_secret_key
```

#### production.docker-compose.yml

```yaml
services:
  # --- Nginx 反向代理 + 静态文件托管 ---
  nginx:
    image: nginx:alpine
    container_name: sw_nginx
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/conf.d/default.conf
      - ./frontend/dist:/usr/share/nginx/html
      - /etc/letsencrypt:/etc/nginx/ssl
    depends_on:
      - backend
    restart: always

  # --- 后端 API 服务（生产模式，使用 gunicorn） ---
  backend:
    build: ./backend
    container_name: sw_backend
    command: gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
    env_file: production.env
    restart: always

  # --- Celery 异步任务 Worker（生产模式，4 并发） ---
  celery_worker:
    build: ./backend
    container_name: sw_celery
    command: celery -A app.tasks.celery_worker worker -l info -c 4
    env_file: production.env
    restart: always
```

> **注意**：生产环境中 DB 和 Redis 使用阿里云 RDS/云 Redis，不在本地 Docker 中运行。

#### nginx.conf（含 WebSocket 代理）

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    # SSL 证书（阿里云免费证书或 Let's Encrypt）
    ssl_certificate     /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;

    # 前端静态文件
    location / {
        root /usr/share/nginx/html;
        try_files $uri $uri/ /index.html;
    }

    # 后端 API 反向代理
    location /api/ {
        proxy_pass http://backend:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSocket 代理（关键！前端实时通信依赖此配置）
    location /api/v1/ws/ {
        proxy_pass http://backend:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 86400;  # WebSocket 长连接，超时设为 24h
    }
}
```

### 3.3 部署步骤

#### 1. 服务器初始化

```bash
# 登录ECS实例
ssh root@your_server_ip

# 安装基础软件
sudo apt update
sudo apt install docker.io docker-compose git curl -y
sudo systemctl start docker
sudo systemctl enable docker
```

#### 2. 安全组配置

开放端口：

| 端口 | 协议 | 用途 |
|------|------|------|
| 22 | TCP | SSH 远程登录 |
| 80 | TCP | HTTP（重定向到 HTTPS） |
| 443 | TCP | HTTPS |

> **安全建议**：RDS 和 Redis 仅允许 ECS 内网访问，不开放公网端口。数据库白名单限制为 ECS 内网 IP。

#### 3. 代码部署

```bash
# 克隆代码
git clone https://github.com/your-repo/screenwriter-pro.git
cd screenwriter-pro

# 配置环境变量
cp production.env .env
# 编辑 .env 填入真实的数据库地址和密钥
```

#### 4. 数据库迁移

```bash
# 执行数据库迁移（Alembic）
docker compose -f production.docker-compose.yml run --rm backend alembic upgrade head
```

#### 5. 构建前端

```bash
cd frontend
pnpm install
pnpm build  # 输出到 frontend/dist/
```

#### 6. 启动服务

```bash
# 启动生产环境
docker compose -f production.docker-compose.yml up -d

# 查看服务状态
docker compose -f production.docker-compose.yml ps

# 查看日志
docker compose -f production.docker-compose.yml logs -f
```

---

## 四、安全与合规配置

### 4.1 密钥管理

| 措施 | 说明 |
|------|------|
| 环境变量隔离 | `.env.local` 和 `production.env` 加入 `.gitignore`，不提交到代码库 |
| 模板文件 | `.env.example` 提交到 Git，不含真实密钥值 |
| 生产密钥 | 使用阿里云 KMS 或 ECS 实例 RAM 角色管理敏感密钥 |
| 密码轮换 | 数据库密码定期轮换（建议每季度） |
| API Key 安全 | 后端 `config.py` 在 mock 模式下禁止加载真实 API Key |

### 4.2 网络安全

| 措施 | 说明 |
|------|------|
| 内网隔离 | RDS 和 Redis 使用内网连接，不暴露公网 |
| 安全组 | ECS 安全组仅开放 22/80/443 端口 |
| 数据库白名单 | RDS 白名单限制为 ECS 内网 IP |
| SSL/TLS | 全站 HTTPS，WebSocket 使用 WSS |

### 4.3 合规要求

| 合规项 | 要求 | 时间线 |
|--------|------|--------|
| ICP 备案 | 域名解析到国内节点必须备案 | 购买 ECS 时同步提交，7-15 个工作日 |
| 公安备案 | 网站上线后 30 日内完成 | 上线后立即申请 |
| AI 备案 | 面向公众的 AI 服务需备案 | 建议先采用邀请制控制用户规模 |
| 免责声明 | AI 生成内容需添加免责声明 | 上线前完成 |

---

## 五、监控与运维

### 5.1 监控方案

| 监控项 | 方案 | 告警方式 |
|--------|------|---------|
| 服务器状态 | 阿里云云监控（免费） | 邮件/短信 |
| 应用异常 | Sentry（免费额度） | 邮件/钉钉 |
| AI 用量 | 自建 Token 统计仪表盘 | 邮件 |
| 数据库性能 | RDS 控制台监控 | 邮件 |

### 5.2 运维流程

**日常维护：**

- 每日检查服务状态：`docker compose ps`
- 每周清理 Docker 日志：`docker compose logs --tail=1000 > /dev/null`
- 每月更新依赖库，检查安全漏洞

**故障处理：**

- 服务异常：`restart: always` 策略自动重启
- 数据库连接失败：后端自动重试 + 降级提示
- AI 服务不可用：自动降级为 Mock Provider

**扩容策略：**

| 指标 | 阈值 | 扩容动作 |
|------|------|---------|
| CPU 使用率 | > 80% 持续 5 分钟 | 升级 ECS 规格 |
| 内存使用率 | > 90% 持续 5 分钟 | 升级 ECS 规格 |
| 数据库连接池 | 满载 | 增加 RDS 连接数或升级规格 |

### 5.3 日志管理

```bash
# 查看所有服务日志
docker compose logs -f

# 查看特定服务最近 100 行日志
docker compose logs --tail=100 backend

# 导出日志到文件
docker compose logs backend > backend_$(date +%Y%m%d).log
```

---

## 六、备份与恢复

### 6.1 数据库备份策略

| 备份类型 | 频率 | 存储位置 | 保留周期 |
|---------|------|---------|---------|
| RDS 自动备份 | 每日 | 阿里云 RDS | 7 天 |
| RDS 日志备份 | 实时 | 阿里云 RDS | 7 天 |
| 手动 pg_dump | 每日（Cron） | OSS 异地存储 | 30 天 |
| 恢复演练 | 每季度 | 测试环境 | — |

### 6.2 备份脚本

```bash
#!/bin/bash
# backup.sh - 每日定时备份到 OSS
BACKUP_FILE="screenwriter_$(date +%Y%m%d_%H%M%S).sql"

# 从 RDS 导出
pg_dump -h rds-xxxx.pg.rds.aliyuncs.com -U prod_user -d screenwriter_prod > /tmp/$BACKUP_FILE

# 上传到 OSS
ossutil cp /tmp/$BACKUP_FILE oss://your-bucket/backups/$BACKUP_FILE

# 清理本地临时文件
rm /tmp/$BACKUP_FILE

# 清理 30 天前的备份
ossutil rm oss://your-bucket/backups/ --include "*.sql" --expire-days 30
```

### 6.3 恢复流程

```bash
# 1. 从 OSS 下载备份
ossutil cp oss://your-bucket/backups/screenwriter_20260428.sql ./

# 2. 恢复到 RDS
psql -h rds-xxxx.pg.rds.aliyuncs.com -U prod_user screenwriter_prod < screenwriter_20260428.sql

# 3. 验证数据完整性
docker compose exec backend python -c "from app.db.session import SessionLocal; print('OK')"
```

---

## 七、迁移方案

### 7.1 本地 → 云端数据迁移

```bash
# 1. 本地数据库导出
docker compose exec db pg_dump -U postgres screenwriter > backup.sql

# 2. 上传到 OSS
ossutil cp backup.sql oss://your-bucket/backups/

# 3. 生产环境导入
ossutil cp oss://your-bucket/backups/backup.sql ./
psql -h rds_host -U prod_user screenwriter_prod < backup.sql
```

### 7.2 服务迁移检查清单

- [ ] Git 仓库推送到生产环境
- [ ] 配置 `.env` 生产环境变量
- [ ] 修改数据库连接字符串为 RDS 内网地址
- [ ] 修改 Redis 连接字符串为云 Redis 内网地址
- [ ] 配置 Nginx 反向代理和 SSL 证书
- [ ] 执行 Alembic 数据库迁移
- [ ] 构建前端静态文件（`pnpm build`）
- [ ] 启动所有服务（`docker compose up -d`）
- [ ] 基础功能测试
- [ ] WebSocket 连接测试
- [ ] AI 生成功能测试
- [ ] 导出功能测试

---

## 八、成本控制

### 8.1 LLM Token 管理

AI 调用费用是最大的变量成本，需要主动控制：

| 策略 | 说明 |
|------|------|
| 每用户每日限额 | 建议每日 50K Token/用户 |
| 超额降级 | 超限后降级为 Mock Provider 或提示"今日额度已用完" |
| VIP 机制 | 付费用户可提升或取消限额 |
| 用量仪表盘 | 管理后台展示 Token 用量和费用统计 |

### 8.2 资源优化

| 策略 | 说明 |
|------|------|
| 按需选型 | MVP 阶段使用 2核4G，用户增长后再升级 |
| 抢占式实例 | 非核心服务可使用抢占式实例降低成本 |
| OSS 生命周期 | 30 天前的备份自动转低频存储 |
| CDN 加速 | 前端静态资源通过 CDN 分发，降低 ECS 带宽压力 |

---

## 九、总结

本部署方案基于"本地Docker模拟云端 + AI算力外包"的核心策略，实现了以下目标：

1. **环境一致性**：本地开发与云端生产环境高度一致，Docker Compose 保证零差异
2. **无缝迁移**：仅需修改数据库连接字符串即可从本地迁移到云端
3. **成本可控**：MVP 阶段成本控制在 ¥770/月以内
4. **安全合规**：满足 ICP 备案、公安备案、AI 备案等国内合规要求
5. **易于维护**：基于 Docker 的容器化部署简化运维，完善的监控和备份策略
6. **WebSocket 就绪**：Nginx 配置完整支持 WebSocket 代理，确保实时通信可用
