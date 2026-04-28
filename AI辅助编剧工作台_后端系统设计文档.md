**AI 辅助编剧工作台**

后端系统设计文档

版本：V1.1

日期：2026-04-28

状态：设计草案（待审批）

**1 文档概述**

**1.1 项目背景**

AI 辅助编剧工作台是一款基于无限画布的 AI 辅助编剧工具，通过结构化流程，帮助短剧/漫剧创作者从灵感快速生成可交付下游制作的结构化分镜脚本。本文档定义其后端系统的技术架构、数据模型、API 接口和关键设计决策。

**1.2 设计目标**

-   模块化单体架构：按业务域划分清晰模块边界，各模块通过明确接口通信

-   AI 编排层独立：Prompt 管理和业务逻辑解耦，方便切换模型和优化 Prompt

-   可插拔 AI Provider：通过抽象接口支持多种 AI 服务，开发阶段可用 Mock 节省成本

-   异步任务处理：AI 生成、文件导出等耗时操作通过 Celery 异步执行

-   树状数据模型：支持无限层级的节点树结构，配合 JSONB 存储异构数据

**1.3 技术选型总览**

  --------------- ------------------------ -------------------------------
  **类别**        **选型**                 **说明**
  Web 框架        FastAPI 0.110+           异步支持好，自动 OpenAPI 文档
  ORM             SQLAlchemy 2.0 (async)   成熟稳定，async 原生支持
  数据库迁移      Alembic                  SQLAlchemy 官方迁移工具
  数据库          PostgreSQL 15+           JSONB、自关联查询支持好
  缓存/消息队列   Redis 7+                 Celery broker + 可选缓存
  异步任务        Celery 5+                成熟的分布式任务队列
  认证            PyJWT                    轻量 JWT 库
  密码哈希        bcrypt                   行业标准
  参数校验        Pydantic v2              FastAPI 原生集成
  PDF 生成        weasyprint               CSS 转 PDF，样式灵活
  Excel 生成      openpyxl                 纯 Python，无系统依赖
  模板引擎        Jinja2                   Prompt 模板渲染
  WebSocket       FastAPI WebSocket        原生支持
  容器化          Docker + Compose         开发/部署统一环境
  --------------- ------------------------ -------------------------------

**2 整体架构**

**2.1 架构总览**

系统采用模块化单体 + AI 编排层架构。前端通过 HTTP/WebSocket 与后端通信，后端内部按业务域划分为四个核心模块，AI 能力通过独立的编排层和可插拔 Provider 提供。

**架构分层：**

-   API Layer：FastAPI 路由，负责认证、限流、参数校验

-   Service Layer：业务逻辑，每个模块独立的 Service

-   Repository Layer：数据访问，封装 SQLAlchemy 查询

-   AI Orchestrator：任务调度、Prompt 模板、结果回填

-   AI Provider：可插拔接口，支持 OpenAI、本地模型、Mock 等

**2.2 模块职责**

  ----------------- ----------------------------------------------------------------------- ----------------------------------------
  **模块**          **职责**                                                                **对应 PRD 功能**
  User Module       用户注册、登录、JWT 签发/验证、用户信息管理                             基础用户系统
  Project Module    项目 CRUD、节点树 CRUD、资源池管理、画布状态持久化                      模块一（画布与节点）、模块二（资源池）
  AI Orchestrator   接收 AI 任务请求，选择 Provider，管理 Prompt 模板，异步执行并回填结果   模块三（AI 智能辅助）
  Export Module     组装项目数据，生成 JSON/PDF/Excel 工程包                                模块四（项目交付）
  ----------------- ----------------------------------------------------------------------- ----------------------------------------

**2.3 模块间依赖规则**

-   User Module：无外部依赖，被所有模块依赖（认证）

-   Project Module：依赖 User Module（用户身份），被 AI Orchestrator 和 Export Module 依赖

-   AI Orchestrator：依赖 Project Module（读写节点数据），依赖 AI Provider 抽象层

-   Export Module：依赖 Project Module（读取项目全量数据）

**2.4 目录结构**

> backend/
>
> app/
>
> main.py \# FastAPI 入口
>
> config.py \# 配置管理
>
> deps.py \# 依赖注入（含 get\_project\_context）
>
> modules/
>
> user/ \# 用户模块
>
> router.py
>
> service.py
>
> schema.py
>
> model.py
>
> project/ \# 项目模块
>
> router.py
>
> service.py
>
> schema.py
>
> model.py
>
> ai/ \# AI 编排层
>
> router.py
>
> orchestrator.py \# 任务调度与编排
>
> prompts/ \# Prompt 模板目录
>
> generate\_children/ \# 层级生成模板
>
> polish/ \# 润色模板
>
> translate/ \# 提示词翻译模板
>
> providers/ \# AI Provider 抽象层
>
> base.py \# 抽象基类
>
> openai\_provider.py
>
> mock\_provider.py \# 开发调试用
>
> export/ \# 导出模块
>
> router.py
>
> service.py
>
> json\_exporter.py
>
> pdf\_exporter.py
>
> excel\_exporter.py
>
> tasks/ \# 异步任务队列
>
> celery\_worker.py \# Celery 配置
>
> generate\_tasks.py \# AI 生成任务
>
> export\_tasks.py \# 导出任务
>
> utils/ \# 纯工具函数
>
> json\_helper.py \# JSONB 深度合并
>
> tree\_helper.py \# 树形结构转列表
>
> core/ \# 跨模块共享
>
> auth.py \# JWT 工具
>
> exceptions.py \# 统一异常
>
> middleware.py \# 中间件
>
> db/
>
> session.py \# SQLAlchemy session
>
> migrations/ \# Alembic 迁移
>
> tests/
>
> alembic.ini
>
> requirements.txt
>
> Dockerfile

**3 数据模型设计**

**3.1 ER 关系总览**

核心表关系：User 1:N Project 1:N Node（自关联树）。Node 通过 node\_resources 多对多关联资源，跨层级连线数据存储在 projects.canvas\_state JSONB 中。ai\_task\_logs 记录异步任务状态。

**3.2 users 表**

  ------------------ --------------------- -----------------
  **字段**           **类型**              **说明**
  id                 UUID (PK)             主键
  email              VARCHAR(255) UNIQUE   登录邮箱
  username           VARCHAR(100)          用户名
  hashed\_password   VARCHAR(255)          bcrypt 哈希密码
  avatar\_url        VARCHAR(500)          头像（可选）
  created\_at        TIMESTAMP             创建时间
  updated\_at        TIMESTAMP             更新时间
  ------------------ --------------------- -----------------

**3.3 projects 表**

  --------------- ---------------------- ----------------------------------
  **字段**        **类型**               **说明**
  id              UUID (PK)              主键
  owner\_id       UUID (FK → users.id)   项目拥有者（RBAC 预留）
  title           VARCHAR(200)           项目名称
  description     TEXT                   项目简介
  canvas\_state   JSONB                  画布状态（视口、节点位置等）
  status          VARCHAR(20)            draft / in\_progress / completed
  created\_at     TIMESTAMP              创建时间
  updated\_at     TIMESTAMP              更新时间
  --------------- ---------------------- ----------------------------------

**canvas\_state JSONB 结构示例：**

> { \"viewport\": { \"x\": 0, \"y\": 0, \"zoom\": 1.0 },
>
> \"node\_positions\": {
>
> \"node-uuid-1\": { \"x\": 100, \"y\": 200 },
>
> \"node-uuid-2\": { \"x\": 350, \"y\": 200 }
>
> }
>
> }

**3.4 nodes 表（核心，自关联树）**

  ------------- -------------------------------- ---------------------------------------------
  **字段**      **类型**                         **说明**
  id            UUID (PK)                        主键
  project\_id   UUID (FK → projects.id)          所属项目
  parent\_id    UUID (FK → nodes.id, nullable)   父节点 ID（根节点为 NULL）
  type          VARCHAR(30) NOT NULL             节点类型枚举
  title         VARCHAR(300)                     节点标题
  sort\_order   INTEGER                          同级排序序号
  content       JSONB NOT NULL DEFAULT \'{}\'    按类型存储不同结构化数据
  meta          JSONB DEFAULT \'{}\'             系统技术数据（坐标、AI 参数等）
  version       INTEGER DEFAULT 1                乐观锁版本号，每次更新 +1
  ai\_status    VARCHAR(20)                      none / pending / generating / done / failed
  created\_at   TIMESTAMP                        创建时间
  updated\_at   TIMESTAMP                        更新时间
  ------------- -------------------------------- ---------------------------------------------

**type 枚举值：**

  ----------- ---------- ---------- ------------------------------------------------------------------
  **type**    **含义**   **层级**   **content JSONB 结构**
  outline     大纲       L1         { summary, theme }
  act         分幕       L2         { summary, acts\[\] }
  episode     分集       L3         { episode\_number, summary, key\_events\[\] }
  script      剧本       L4         { text, dialogues\[\], scene\_description }
  shot        分镜       L5         { shot\_number, description, camera, duration, english\_prompt }
  character   人物卡片   资源       { name, role, age, appearance, personality }
  scene       场景卡片   资源       { name, type, description }
  ----------- ---------- ---------- ------------------------------------------------------------------

设计决策：人物和场景作为特殊类型的节点存储在同一张 nodes 表中，通过 parent\_id = NULL + type IN (\'character\', \'scene\') 标识为项目级资源。资源池和故事节点共享同一套 CRUD 逻辑，通过 node\_resources 关联表建立引用关系。

**3.5 node\_resources 表（多对多关联）**

  ---------------- ---------------------- -------------------
  **字段**         **类型**               **说明**
  id               UUID (PK)              主键
  node\_id         UUID (FK → nodes.id)   剧本/分镜节点
  resource\_id     UUID (FK → nodes.id)   人物/场景资源节点
  resource\_type   VARCHAR(20)            character / scene
  created\_at      TIMESTAMP              关联时间
  ---------------- ---------------------- -------------------

唯一约束：UNIQUE(node\_id, resource\_id)，避免重复关联。

**3.6 节点连线（跨层级引用）**

> **性能设计决策**：连线本质上是"画布的视图状态"，而非核心业务逻辑数据（不像人物和剧本）。因此将连线数据存入 `projects.canvas_state` 的 JSONB 字段中，与 `node_positions` 存在一起，读取画布状态时一并拉取，减少一次数据库查询，避免大项目（上千节点）时连线查询成为性能瓶颈。

**canvas\_state JSONB 完整结构：**

> { \"viewport\": { \"x\": 0, \"y\": 0, \"zoom\": 1.0 },
>
> \"node\_positions\": {
>
> \"node-uuid-1\": { \"x\": 100, \"y\": 200 },
>
> \"node-uuid-2\": { \"x\": 350, \"y\": 200 }
>
> },
>
> \"connections\": \[
>
> { \"id\": \"conn-uuid-1\", \"source\": \"node-uuid-1\", \"target\": \"node-uuid-2\", \"label\": \"伏笔\" },
>
> { \"id\": \"conn-uuid-2\", \"source\": \"node-uuid-3\", \"target\": \"node-uuid-5\", \"label\": \"呼应\" }
>
> \]
>
> }

**连线数据结构说明：**

  -------------- --------------------- --------------------------
  **字段**        **类型**              **说明**
  id              VARCHAR (UUID)        连线唯一标识
  source          VARCHAR (UUID)        连线起点节点 ID
  target          VARCHAR (UUID)        连线终点节点 ID
  label           VARCHAR (50)          连线上的文字（如"伏笔"、"呼应"）
  -------------- --------------------- --------------------------

设计决策：虽然 parent\_id 解决了层级关系（树），但画布上可能存在跨层级引用（如"第1集的死因"和"第10集的真相"连线表示伏笔）。连线作为画布视图状态的一部分，随 canvas\_state 一并读写，无需独立数据库表，性能更优。

**3.7 ai\_task\_logs 表（异步任务日志）**

  ------------------ ------------------------- -------------------------------------------------
  **字段**           **类型**                  **说明**
  id                 UUID (PK)                 主键
  project\_id        UUID (FK → projects.id)   所属项目
  node\_id           UUID (FK → nodes.id)      目标节点
  task\_type         VARCHAR(30)               generate\_children / polish / translate\_prompt
  task\_status       VARCHAR(20)               pending / running / success / failed
  celery\_task\_id   VARCHAR(255)              Celery 任务 ID，用于状态追踪
  input\_summary     TEXT                      输入摘要（用于调试）
  error\_message     TEXT                      失败时的错误信息
  duration\_ms       INTEGER                   执行耗时（毫秒）
  request\_id        VARCHAR(50)               链路追踪 ID
  created\_at        TIMESTAMP                 创建时间
  finished\_at       TIMESTAMP                 完成时间
  ------------------ ------------------------- -------------------------------------------------

**3.8 索引设计**

> \-- nodes 表关键索引
>
> CREATE INDEX idx\_nodes\_project\_id ON nodes(project\_id);
>
> CREATE INDEX idx\_nodes\_parent\_id ON nodes(parent\_id);
>
> CREATE INDEX idx\_nodes\_project\_type ON nodes(project\_id, type);
>
> CREATE INDEX idx\_nodes\_ai\_status ON nodes(ai\_status) WHERE ai\_status != \'none\';
>
> \-- node\_resources 关联索引
>
> CREATE INDEX idx\_node\_resources\_node\_id ON node\_resources(node\_id);
>
> CREATE INDEX idx\_node\_resources\_resource\_id ON node\_resources(resource\_id);
>
> \-- ai\_task\_logs 查询索引
>
> CREATE INDEX idx\_ai\_tasks\_project ON ai\_task\_logs(project\_id);
>
> CREATE INDEX idx\_ai\_tasks\_status ON ai\_task\_logs(task\_status);

**4 API 接口设计**

**4.1 API 规范**

-   基路径：/api/v1

-   认证：Bearer Token (JWT)，除注册/登录外所有接口需携带

-   响应格式统一：{ code, message, data }

**成功响应：**

> { \"code\": 0, \"message\": \"success\", \"data\": { \... } }

**错误响应：**

> { \"code\": 40001, \"message\": \"节点不存在\", \"data\": null, \"request\_id\": \"req-uuid\" }

**服务端错误：**

> { \"code\": 50000, \"message\": \"服务内部错误，请稍后重试\", \"data\": null, \"request\_id\": \"req-uuid\" }

（开发环境额外返回 detail 字段）

**4.2 用户模块 API**

  ---------- ---------------- --------------------
  **方法**   **路径**         **说明**
  POST       /auth/register   用户注册
  POST       /auth/login      用户登录，返回 JWT
  POST       /auth/refresh    刷新 access\_token
  GET        /users/me        获取当前用户信息
  PUT        /users/me        更新用户信息
  ---------- ---------------- --------------------

**4.3 项目模块 API**

**4.3.1 项目 CRUD**

  ---------- -------------------------- -----------------------------------
  **方法**   **路径**                   **说明**
  POST       /projects                  创建项目
  GET        /projects                  获取当前用户的项目列表
  GET        /projects/{id}             获取项目详情
  PUT        /projects/{id}             更新项目信息
  DELETE     /projects/{id}             删除项目及所有节点
  GET        /projects/{id}/dashboard   聚合接口：项目+画布+节点树+资源池
  ---------- -------------------------- -----------------------------------

**dashboard 聚合接口返回结构：**

> { \"project\": { \"id\", \"title\", \"status\" },
>
> \"user\": { \"id\", \"username\" },
>
> \"canvas\_state\": { \"viewport\": {\...}, \"node\_positions\": {\...} },
>
> \"node\_tree\": \[ \... \],
>
> \"resource\_pool\": { \"characters\": \[\...\], \"scenes\": \[\...\] },
>
> \"ai\_tasks\": { \"running\": 2, \"pending\": 1 } }

**4.3.2 节点 CRUD**

  ---------- --------------------------- --------------------------------------------
  **方法**   **路径**                    **说明**
  POST       /projects/{id}/nodes        创建节点（指定 parent\_id 和 type）
  GET        /projects/{id}/nodes        获取项目所有节点（支持 ?type 过滤）
  GET        /projects/{id}/nodes/tree   获取节点树结构
  GET        /nodes/{id}                 获取单个节点详情
  PUT        /nodes/{id}                 更新节点（需携带 version 乐观锁）
  DELETE     /nodes/{id}                 删除节点及其所有子节点
  PATCH      /nodes/{id}/move            移动节点（更改 parent\_id 或 sort\_order）
  PATCH      /nodes/batch-move           批量移动节点
  ---------- --------------------------- --------------------------------------------

**4.3.3 资源关联**

  ---------- ----------------------------- ---------------------------------
  **方法**   **路径**                      **说明**
  POST       /nodes/{id}/resources         关联资源（拖拽人物/场景到节点）
  GET        /nodes/{id}/resources         获取节点关联的所有资源
  DELETE     /nodes/{id}/resources/{rid}   取消关联
  ---------- ----------------------------- ---------------------------------

> **注意**：节点连线（跨层级引用）数据存储在 `canvas_state.connections` 中，通过 `PUT /projects/{id}/canvas` 和 `GET /projects/{id}/canvas` 接口一并读写，无需独立的连线 CRUD 接口。

**4.3.4 画布状态**

  ---------- ----------------------- --------------
  **方法**   **路径**                **说明**
  PUT        /projects/{id}/canvas   保存画布状态
  GET        /projects/{id}/canvas   获取画布状态
  ---------- ----------------------- --------------

**4.4 AI 编排层 API**

  ---------- ------------------------- -----------------------------------------
  **方法**   **路径**                  **说明**
  POST       /ai/generate              提交 AI 生成任务（异步，返回 task\_id）
  GET        /ai/tasks/{task\_id}      查询任务状态和结果
  GET        /projects/{id}/ai/tasks   获取项目的所有 AI 任务列表
  ---------- ------------------------- -----------------------------------------

**action 枚举值：**

  -------------------- ---------------------- ------------------------------- ------------------------------
  **action**           **说明**               **输入**                        **输出**
  generate\_children   根据父节点生成子节点   父节点 ID + 子节点类型 + 数量   创建 N 个子节点
  polish               润色节点内容           节点 ID                         更新节点 content
  translate\_prompt    翻译为英文提示词       节点 ID（分镜节点）             更新 content.english\_prompt
  -------------------- ---------------------- ------------------------------- ------------------------------

**4.5 导出模块 API**

  ---------- ------------------------------ ----------------------
  **方法**   **路径**                       **说明**
  POST       /projects/{id}/export          提交导出任务（异步）
  GET        /exports/{task\_id}/download   下载导出文件
  ---------- ------------------------------ ----------------------

**4.6 WebSocket 实时推送**

用于 AI 任务状态和导出任务的实时推送，避免前端轮询。

> WS /api/v1/ws/projects/{id}
>
> // 服务端推送消息格式
>
> { \"type\": \"ai\_task\_update\", \"task\_id\": \"uuid\", \"status\": \"success\", \"node\_id\": \"uuid\" }
>
> { \"type\": \"ai\_task\_progress\", \"task\_id\": \"uuid\", \"progress\": 0.6, \"message\": \"正在生成第 6 集\...\" }
>
> { \"type\": \"export\_done\", \"task\_id\": \"uuid\", \"download\_url\": \"/exports/{id}/download\" }

**4.7 错误码规划**

  ---------- -------------- --------------------------
  **范围**   **含义**       **示例**
  400xx      请求参数错误   40001 节点不存在
  401xx      认证失败       40101 Token 过期
  403xx      权限不足       40301 无权操作此项目
  409xx      冲突           40901 版本冲突（乐观锁）
  500xx      服务端错误     50001 AI 服务调用失败
  ---------- -------------- --------------------------

**5 AI 编排层设计**

**5.1 整体架构**

AI 编排层是整个系统最复杂的模块，由四个核心组件构成：

-   Router：接收前端请求，创建任务记录，投递到 Celery

-   Orchestrator：任务调度与编排，协调各组件完成生成流程

-   Context Builder：从数据库收集并组装 AI 生成所需的上下文

-   Prompt Template Engine：使用 Jinja2 渲染 Prompt 模板

**5.2 Context Builder（上下文组装器）**

输入：node\_id + action。输出：结构化的 context dict。组装逻辑：

-   当前节点信息（title, content, type）

-   父节点链（从当前节点到根节点的完整路径）

-   兄弟节点（同级节点的标题和摘要，理解节奏）

-   关联资源（人物设定、场景描述）

-   全局设定（项目级人物池、世界观）

-   前情提要（前序兄弟节点的内容摘要）

依赖注入：在 deps.py 中提供 get\_project\_context() 辅助函数，方便 AI 模块调用。

**5.3 Prompt Template Engine**

使用 Jinja2 模板管理 Prompt，按 action 类型分模板：

> modules/ai/prompts/
>
> generate\_children/
>
> outline\_to\_act.j2 \# 大纲 → 分幕
>
> act\_to\_episode.j2 \# 分幕 → 分集
>
> episode\_to\_script.j2 \# 分集 → 剧本
>
> script\_to\_shot.j2 \# 剧本 → 分镜
>
> polish/
>
> script\_polish.j2 \# 剧本润色
>
> shot\_polish.j2 \# 分镜润色
>
> translate/
>
> shot\_to\_prompt.j2 \# 分镜 → 英文提示词

**Prompt 模板管理策略：**

-   版本化：模板文件命名带版本号，如 episode\_to\_script\_v2.j2，回滚方便

-   A/B 测试：同一 action 可配置多个模板，按比例分流测试效果

-   热更新：模板存文件系统，修改后无需重启服务

-   参数校验：Context Builder 输出必须经过 Pydantic 校验，确保模板渲染不缺变量

**5.4 AI Provider 抽象层**

抽象基类定义三个核心方法：

-   generate(prompt, \*\*kwargs) → str：同步生成，返回完整文本

-   stream(prompt, \*\*kwargs) → AsyncIterator\[str\]：流式生成，用于实时推送进度

-   generate\_json(prompt, \*\*kwargs) → dict：生成并解析为 JSON（用于结构化输出）

已规划的 Provider 实现：

-   OpenAIProvider：调用 OpenAI API，支持 GPT-4/Claude 等模型

-   MockProvider：开发调试用，返回预设的假数据，节省成本

**5.5 AI 任务执行流程**

以"生成子节点"为例的完整流程：

-   1\. 前端 POST /ai/generate → API 创建 ai\_task\_logs 记录（status=pending）

-   2\. API 投递 Celery task，返回 task\_id 给前端

-   3\. Celery Worker 更新 status=running，调用 Context Builder 组装上下文

-   4\. Prompt Template Engine 渲染模板

-   5\. 调用 AI Provider.generate() 获取结果

-   6\. 解析结果，批量创建子节点，写入数据库

-   7\. 更新 status=success，通过 WebSocket 推送完成通知

-   8\. 前端收到通知后调用 GET /nodes/tree 刷新画布

**5.6 错误处理与重试策略**

**Celery 任务配置：**

-   max\_retries=3，首次重试间隔 5s

-   retry\_backoff=True，指数退避：5s → 10s → 20s

-   retry\_backoff\_max=60，最大重试间隔 60s

-   retry\_jitter=True，加随机抖动，避免惊群

-   仅对 AIProviderError 和 TimeoutError 自动重试

**流式输出降级策略：**

-   若流式传输中断（网络波动、WebSocket 断连、模型不支持稳定流式），Worker 应自动降级为"同步生成模式"
-   降级后，完整结果暂存于 Redis 缓存中（key: `task:result:{task_id}`，TTL: 1h），任务标记为 `waiting_poll`
-   前端通过轮询 `GET /ai/tasks/{task_id}` 作为兜底方案拉取完整结果
-   降级事件记录到 ai\_task\_logs 的 error\_message 字段，便于排查

**6 导出模块设计**

**6.1 导出流程**

导出为异步任务，通过 Celery 执行，完成后通过 WebSocket 通知前端下载。

**6.2 JSON 导出（标准工程包）**

采用嵌套树形结构（Story Structure），比扁平列表更适合还原画布结构。包含：

-   project：项目基本信息、导出时间、版本号

-   characters：所有人物卡片列表

-   scenes：所有场景卡片列表

-   story\_structure：完整节点树，每个分镜节点包含 resources 字段标注关联的人物和场景

**6.3 PDF 导出**

使用 weasyprint 生成，结构：

-   封面 → 人物表 → 场景表 → 分集剧本 → 分镜脚本

-   分镜表格化展示：镜头号 \| 描述 \| 人物 \| 场景 \| 英文提示词

-   分镜预览图占位符：在 PDF 中为每个分镜生成一个 QR Code 二维码，内容为该分镜的 `english_prompt`，并附带文字说明"扫描查看 AI 生成提示词"或"图片将在后续补充"。比单纯的白框更实用，制作团队可直接扫码获取提示词用于 AI 绘图工具（如 Midjourney / DALL-E）。QR Code 生成使用 `qrcode` Python 库。

**6.4 Excel 导出**

使用 openpyxl 生成，多 Sheet 结构：

  ----------- --------------------------------------------
  **Sheet**   **内容**
  人物表      姓名、角色定位、年龄、外貌、性格
  场景表      场景名、类型、描述
  分镜脚本    集数、镜头号、描述、人物、场景、英文提示词
  ----------- --------------------------------------------

**6.5 文件存储策略**

MVP 阶段使用本地存储，生产环境建议迁移至对象存储（S3 / OSS / MinIO）。

> exports/{project\_id}/{project\_title}\_v1.json
>
> exports/{project\_id}/{project\_title}\_v1.pdf
>
> exports/{project\_id}/{project\_title}\_v1.xlsx

**7 认证与安全设计**

**7.1 JWT 双令牌机制**

-   access\_token：有效期 24h，用于接口认证

-   refresh\_token：有效期 7d，用于刷新 access\_token

-   登录时同时返回双 Token，前端存储在本地

-   access\_token 过期后，前端自动使用 refresh\_token 刷新

**7.2 RBAC 预留设计**

MVP 阶段仅实现基础权限控制，但预留协作扩展能力：

-   projects 表使用 owner\_id 字段（而非 user\_id），为未来的项目成员表预留空间

-   权限校验接口预留：is\_project\_member(project\_id, user\_id)，MVP 阶段仅校验 owner

-   未来可扩展为：owner / editor / viewer 等角色

**7.3 安全措施**

  ---------------------- ------------------------------------------
  **措施**               **说明**
  密码存储               bcrypt，cost factor ≥ 12
  JWT 密钥               从环境变量读取，不硬编码
  请求限流               慢速接口（AI 生成）按用户限流：5 次/分钟
  SQL 注入               SQLAlchemy ORM 参数化查询
  XSS                    API 只返回 JSON，无 HTML 渲染
  CORS                   仅允许指定前端域名
  输入校验               所有接口入参通过 Pydantic schema 校验
  日志脱敏               密码、Token、API Key 不进入日志
  request\_id 链路追踪   贯穿 API → Celery → AI → DB 全链路
  ---------------------- ------------------------------------------

**8 错误处理与日志**

**8.1 统一异常体系**

基于 AppException 基类的继承体系：

-   NotFoundError：资源不存在（404）

-   PermissionDeniedError：权限不足（403）

-   VersionConflictError：乐观锁冲突（409）

-   AIProviderError：AI 服务调用失败（500）

-   RateLimitError：请求过于频繁（429）

全局异常处理器确保：

-   所有 AppException 返回统一格式：{ code, message, data, request\_id }

-   未捕获异常返回 50000，开发环境额外返回 detail

**8.2 日志规范**

**结构化日志格式：**

> \[2026-04-28 10:00:00\] \[INFO\] \[req-uuid\] \[user:123\] POST /api/v1/ai/generate - 200 - 45ms

**日志级别规范：**

  ---------- ---------------------------------------------
  **级别**   **用途**
  DEBUG      开发调试信息（SQL 语句、Prompt 原文）
  INFO       正常业务流程（请求处理、任务完成）
  WARNING    可恢复异常（AI 重试、版本冲突）
  ERROR      不可恢复异常（数据库连接失败、AI 服务宕机）
  ---------- ---------------------------------------------

**request\_id 链路追踪：**

-   每个 HTTP 请求自动生成 request\_id，贯穿日志

-   Celery 任务继承请求的 request\_id，确保全链路可追踪

-   前端报错时返回 request\_id，后端日志搜索即可定位问题

**9 基础设施与部署**

**9.1 项目依赖**

**requirements.txt 核心依赖：**

  ---------- ----------------------- ----------
  **类别**   **包名**                **版本**
  Web        fastapi                 0.110.0
  Web        uvicorn\[standard\]     0.27.0
  Web        python-multipart        0.0.9
  Database   sqlalchemy\[asyncio\]   2.0.27
  Database   asyncpg                 0.29.0
  Database   alembic                 1.13.1
  Auth       pyjwt                   2.8.0
  Auth       bcrypt                  4.1.2
  Auth       passlib                 1.7.4
  AI         openai                  1.12.0
  AI         jinja2                  3.1.3
  Tasks      celery\[redis\]         5.3.6
  Tasks      redis                   5.0.1
  Export     weasyprint              61.2
  Export     openpyxl                3.1.2
  Utils      pydantic                2.6.1
  Utils      pydantic-settings       2.1.0
  Dev        pytest                  8.0.0
  Dev        pytest-asyncio          0.23.3
  Dev        httpx                   0.27.0
  ---------- ----------------------- ----------

**9.2 Docker Compose 开发环境**

开发环境包含四个服务：

-   app：FastAPI 应用服务，端口 8000

-   celery\_worker：Celery 异步任务工作进程

-   postgres：PostgreSQL 15 数据库，端口 5432

-   redis：Redis 7 缓存/消息队列，端口 6379

**环境变量配置：**

-   DATABASE\_URL=postgresql+asyncpg://user:pass\@postgres:5432/screenwriter

-   REDIS\_URL=redis://redis:6379/0

-   JWT\_SECRET\_KEY=（从环境变量读取）

-   AI\_PROVIDER=openai/mock（可切换）

-   OPENAI\_API\_KEY=（生产环境配置）

**API Key 安全隔离：**

在 `config.py` 中增加安全校验逻辑：当 `AI_PROVIDER=mock` 时，禁止加载真实的 `OPENAI_API_KEY`，防止开发人员误跑真实流量产生费用。具体实现：

```python
# config.py
AI_PROVIDER: str = os.getenv("AI_PROVIDER", "mock")
OPENAI_API_KEY: str | None = None

if AI_PROVIDER != "mock":
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
    if not OPENAI_API_KEY:
        raise ValueError(f"AI_PROVIDER={AI_PROVIDER} requires OPENAI_API_KEY to be set")
else:
    logger.warning("Running in MOCK mode - real API keys will NOT be loaded")
```

**9.3 数据库备份策略**

编剧工作台的核心资产是创作数据（剧本、人物设定、分镜脚本等），数据丢失不可接受。部署时必须配置：

-   PostgreSQL 每日自动备份（`pg_dump`），建议凌晨低峰期执行
-   备份文件存储到异地存储（S3 / OSS / MinIO），保留最近 30 天
-   备份脚本纳入 Docker Compose 或 Cron Job 管理
-   定期（每季度）进行一次备份恢复演练，验证备份可用性

**10 开发路线图**

  ---------------------- -------------------------------------------------------------- ------------------------------------------------
  **阶段**               **目标**                                                       **后端交付物**
  第一阶段：原型验证     实现用户系统、项目 CRUD、节点树 CRUD、资源池、画布状态持久化   完整的 REST API + 数据库迁移
  第二阶段：AI 接入      实现 AI 编排层、层级生成、内容润色、提示词翻译                 AI Provider + Celery 异步任务 + WebSocket 推送
  第三阶段：交付与优化   实现工程包导出、节点连线、自动布局、性能优化                   JSON/PDF/Excel 导出 + 全链路日志
  ---------------------- -------------------------------------------------------------- ------------------------------------------------
