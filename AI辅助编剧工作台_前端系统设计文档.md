# AI 辅助编剧工作台

## 前端系统设计文档

**版本：** V1.1
**日期：** 2026-04-28
**状态：** 设计草案（待审批）
**配套文档：** 后端系统设计文档 V1.1

---

## 1 文档概述

### 1.1 项目背景

AI 辅助编剧工作台是一款基于无限画布的 AI 辅助编剧工具，通过结构化流程，帮助短剧/漫剧创作者从灵感快速生成可交付下游制作的结构化分镜脚本。本文档定义其前端系统的技术选型、目录结构、核心模块设计、API 对接策略及关键交互细节。

### 1.2 设计目标

- **无限画布体验**：基于 React Flow 构建流畅的节点图编辑器，支持拖拽、缩放、连线
- **AI 驱动创作**：实时对接 AI 生成接口，支持流式渲染和乐观更新
- **专业工具级体验**：Undo/Redo、错误边界、离线恢复、防抖保存，确保创作数据安全
- **前后端类型对齐**：TypeScript 类型定义与后端 Pydantic Schema 严格对应

### 1.3 与后端设计文档的关系

本文档基于后端系统设计文档 V1.1 编写，API 接口、数据结构、WebSocket 协议均与之对齐。关键对齐点：

- 节点连线数据存储在 `canvas_state.connections` JSONB 中（非独立表）
- AI 任务支持流式输出降级（WebSocket 断连时降级为轮询）
- 节点更新需携带 `version` 字段实现乐观锁
- 导出文件下载使用 Blob 响应

---

## 2 技术选型

### 2.1 核心技术栈

| 类别 | 选型 | 理由 |
|------|------|------|
| 核心框架 | React 19 | 2026 年标准，React Forget 编译器优化无限画布重渲染性能 |
| 状态管理 | Zustand 5 | 轻量级，适合处理画布复杂状态，避免 Redux 样板代码 |
| 画布库 | React Flow 2026 | 专门用于构建节点图、流程图和无限画布，完美匹配后端 nodes 结构 |
| UI 组件库 | ShadCN UI (Tailwind CSS) | 可定制、去风格化组件库，适合构建专业工具 |
| 网络请求 | TanStack Query 5 | 强大的数据获取和缓存管理，处理复杂 API 依赖关系 |
| 构建工具 | Vite 6 | 极快冷启动和热更新，提升开发体验 |
| 实时通信 | WebSocket + 轮询降级 | AI 任务进度推送，WebSocket 不可用时自动降级为轮询 |
| 虚拟滚动 | @tanstack/react-virtual | 资源池列表虚拟化，支持 50+ 卡片流畅渲染 |
| 拖拽 | dnd-kit | 轻量级拖拽库，支持资源卡片拖拽到画布节点 |
| 错误边界 | react-error-boundary | 组件级错误捕获，防止白屏崩溃 |
| QR Code | qrcode.react | PDF 导出中分镜占位二维码的前端预览 |

### 2.2 开发依赖

```json
{
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "zustand": "^5.0.0",
    "@xyflow/react": "^2026.1.0",
    "@tanstack/react-query": "^5.0.0",
    "@tanstack/react-virtual": "^3.0.0",
    "@dnd-kit/core": "^6.0.0",
    "@dnd-kit/sortable": "^8.0.0",
    "axios": "^1.7.0",
    "shadcn/ui": "latest",
    "tailwindcss": "^4.0.0",
    "qrcode.react": "^4.0.0",
    "react-error-boundary": "^5.0.0",
    "clsx": "^2.0.0",
    "date-fns": "^4.0.0",
    "uuid": "^10.0.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "vite": "^6.0.0",
    "@vitejs/plugin-react": "^4.0.0",
    "vite-plugin-mock": "^3.0.0",
    "vitest": "^2.0.0",
    "@testing-library/react": "^16.0.0"
  }
}
```

---

## 3 目录结构

```
frontend/
├── public/                    # 静态资源
├── src/
│   ├── assets/                # 图片、全局样式
│   ├── components/            # 通用组件
│   │   ├── ErrorBoundary.tsx  # 错误边界（防止白屏崩溃）
│   │   ├── OfflineIndicator.tsx  # 离线/网络异常提示条
│   │   ├── LoadingSpinner.tsx
│   │   └── ConfirmDialog.tsx
│   ├── lib/                   # 工具函数、配置
│   │   ├── constants.ts       # 全局常量
│   │   ├── utils.ts           # 通用工具函数
│   │   └── cn.ts              # clsx + tailwind-merge 封装
│   ├── hooks/                 # 自定义 Hooks
│   │   ├── useAuth.ts         # 认证相关
│   │   ├── useProject.ts      # 项目 CRUD
│   │   ├── useNodes.ts        # 节点树 CRUD
│   │   ├── useAI.ts           # AI 任务提交与状态
│   │   ├── useWebSocket.ts    # WebSocket 连接管理
│   │   ├── useCanvas.ts       # 画布操作（缩放、平移）
│   │   ├── useUndoRedo.ts     # Undo/Redo 快捷键
│   │   └── useOnlineStatus.ts # 网络状态检测
│   ├── store/                 # Zustand 状态管理
│   │   ├── authStore.ts       # 认证状态
│   │   ├── projectStore.ts    # 项目/画布状态（核心，含防抖保存）
│   │   ├── aiStore.ts         # AI 任务状态
│   │   └── historyStore.ts    # Undo/Redo 状态栈
│   ├── services/              # API 服务层
│   │   ├── apiClient.ts       # Axios 封装（带拦截器、Token 刷新）
│   │   ├── authService.ts     # 认证 API
│   │   ├── projectService.ts  # 项目 API
│   │   ├── nodeService.ts     # 节点 CRUD API
│   │   ├── aiService.ts       # AI 生成 API
│   │   ├── exportService.ts   # 导出 API
│   │   └── canvasAdapter.ts   # 画布数据适配器（纯函数，可单元测试）
│   ├── types/                 # TypeScript 类型定义（与后端 Pydantic 对齐）
│   │   ├── user.ts
│   │   ├── project.ts         # 对应后端 Project Schema
│   │   ├── node.ts            # 对应后端 Node Schema
│   │   ├── ai.ts              # AI 任务相关类型
│   │   ├── api.ts             # 通用 API 响应类型
│   │   └── canvas.ts          # 画布状态类型（CanvasState, RFNode, RFEdge）
│   ├── views/                 # 页面视图
│   │   ├── Auth/              # 登录/注册页
│   │   │   ├── LoginPage.tsx
│   │   │   └── RegisterPage.tsx
│   │   ├── Dashboard/         # 项目列表页
│   │   │   └── DashboardPage.tsx
│   │   └── Editor/            # 核心画布编辑页
│   │       ├── EditorPage.tsx
│   │       ├── Canvas/        # 无限画布组件（React Flow）
│   │       │   ├── CanvasContainer.tsx
│   │       │   ├── CustomNode.tsx       # 自定义节点渲染
│   │       │   ├── CustomEdge.tsx       # 自定义连线渲染
│   │       │   └── AIGeneratingNode.tsx # AI 生成中占位节点
│   │       ├── Sidebar/       # 左侧边栏
│   │       │   ├── ResourcePool/        # 资源池（虚拟滚动 + 搜索）
│   │       │   │   ├── CharacterList.tsx
│   │       │   │   ├── SceneList.tsx
│   │       │   │   └── ResourceCard.tsx
│   │       │   └── OutlineTree/         # 大纲树导航
│   │       │       └── OutlineTree.tsx
│   │       ├── Panel/         # 右侧属性面板
│   │       │   ├── NodeEditor.tsx       # 节点内容编辑
│   │       │   ├── CharacterEditor.tsx  # 人物卡片编辑
│   │       │   └── SceneEditor.tsx      # 场景卡片编辑
│   │       └── Toolbar/       # 顶部工具栏
│   │           ├── AIToolbar.tsx        # AI 操作按钮
│   │           └── ExportToolbar.tsx     # 导出按钮
│   ├── App.tsx
│   └── main.tsx
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.ts
└── package.json
```

---

## 4 核心模块设计

### 4.1 无限画布 (Infinite Canvas)

基于 React Flow 渲染节点和连线，是整个应用的核心交互区域。

**功能清单：**

- 节点渲染：根据 `type` 渲染不同样式的节点（大纲、分幕、分集、剧本、分镜、人物、场景）
- 节点拖拽：自由拖拽调整位置，拖拽结束后防抖保存；**父节点拖拽时所有子节点跟随移动**（见 Section 5.2.2 详细策略）
- 节点连线：拖拽节点端口创建连线，支持自定义标签（如"伏笔"、"呼应"）
- 视口控制：缩放、平移，状态保存到 `canvas_state.viewport`
- 自动布局：提供一键自动布局功能（可选，第三阶段实现）
- 小地图：右下角显示画布缩略图，方便快速导航

**自定义节点渲染策略：**

| 节点类型 | 渲染样式 | 交互 |
|---------|---------|------|
| outline | 大号卡片，深色背景 | 点击展开子节点 |
| act | 中号卡片，带序号 | 点击展开子节点 |
| episode | 中号卡片，带集数标签 | 点击展开子节点 |
| script | 标准卡片，显示摘要 | 点击右侧面板编辑全文 |
| shot | 小号卡片，显示镜头描述 | 点击右侧面板编辑 |
| character | 头像 + 姓名，彩色边框 | 可拖拽到剧本/分镜节点 |
| scene | 图标 + 场景名，绿色边框 | 可拖拽到剧本/分镜节点 |

### 4.2 AI 面板 (AI Panel)

对应后端 `/ai/generate` 接口，提供 AI 辅助创作的交互入口。

**功能清单：**

- **生成子节点**：选中父节点后，点击"生成下级"，选择子节点类型和数量，提交异步任务
- **内容润色**：选中剧本/分镜节点，点击"润色"，AI 优化文字描述
- **提示词翻译**：选中分镜节点，点击"翻译提示词"，自动生成英文 prompt
- **流式渲染**：对接 WebSocket，AI 生成过程中实时显示进度和预览文字
- **流式渲染 Buffer 机制**：LLM 生成时可能出现"断句"或"回溯"（如先输出"这是一个"又撤回改为"这不是一个"），直接拼接 DOM 会导致文字闪烁跳动。前端设置微缓冲区（Buffer），按句子或标点符号切分后再更新到占位节点；AI 生成内容通常包含 Markdown（粗体、列表），流式过程中标签可能未闭合导致页面崩坏，因此在流式期间使用纯文本渲染，`onComplete` 阶段再进行一次完整的 Markdown 渲染
- **生成中占位节点**：提交任务后在画布上显示"正在生成..."的占位节点，完成后替换为真实内容

**AI 任务状态流转（前端视角）：**

```
用户点击"生成" → 画布显示占位节点（ai_status=pending）
                → WebSocket 推送 progress → 占位节点显示进度条
                → WebSocket 推送 success → 拉取最新节点数据，替换占位节点
                → WebSocket 推送 failed → 占位节点显示错误，提供重试按钮
```

### 4.3 资源管理器 (Resource Manager)

对应后端 `type: character/scene` 的特殊节点，提供可视化的资源池。

**功能清单：**

- **人物卡片列表**：展示所有人物卡片（姓名、角色定位、头像占位）
- **场景卡片列表**：展示所有场景卡片（场景名、类型标签）
- **搜索过滤**：顶部常驻搜索框，支持按名称、标签模糊搜索（资源超过 50 个时搜索比滚动更重要）
- **虚拟滚动**：使用 `@tanstack/react-virtual` 虚拟化渲染，只渲染可视区域卡片
- **拖拽关联**：从资源池拖拽卡片到画布上的剧本/分镜节点，自动建立关联
- **拖拽坐标优化**：虚拟化列表配合 dnd-kit 时，注意计算拖拽坐标偏移量，避免视觉抖动
- **快速创建**：支持在资源池中直接新建人物/场景卡片

### 4.4 节点下方对话面板 (Node Chat Panel)

**设计变更：** 原设计为右侧属性面板，现已变更为节点下方对话面板。详见：[设计变更文档](./设计变更_节点下方对话面板.md)

点击画布节点后，在节点下方显示对话式交互面板。

**功能清单：**

- **节点编辑器**：根据节点 `type` 渲染不同的编辑表单
  - 大纲/分幕/分集：标题 + 摘要文本框
  - 剧本：富文本编辑器（对话、场景描述）
  - 分镜：镜头描述 + 摄像机角度 + 时长 + 英文提示词（只读，AI 生成）
  - 人物：姓名、角色定位、年龄、外貌、性格表单
  - 场景：场景名、类型（内景/外景）、描述表单
- **关联资源展示**：显示当前节点关联的人物和场景卡片
- **版本信息**：显示当前 `version`，用于乐观锁

### 4.5 Undo/Redo 机制

创作工具的刚需，防止误操作导致内容丢失。

**设计原则：**

- **快照范围**：只对 `canvas_state`（位置、视口、连线）和 `nodes.content`（文本内容）做快照，不对整个项目数据做快照，控制内存开销
- **AI 操作处理**：AI 生成这种耗时操作不阻塞主线程去计算快照，等 AI 完成后直接将最终结果作为新状态推入历史栈
- **快捷键**：监听 `Ctrl+Z` / `Ctrl+Y`（Mac 下 `Cmd+Z` / `Cmd+Shift+Z`），这是用户的肌肉记忆
- **最大历史深度**：默认保留最近 50 步操作，超出后丢弃最早的记录
- **差分存储（Diff）**：不存全量快照，使用 Immer 的 `produce` 机制只记录"变化量"（Patch），内存占用降低 90% 以上。对于长剧本（几万字 content），全量快照 50 份 = 几百 MB；差分存储仅需几 MB
- **输入节流**：对于连续的输入事件（如用户打字），不每次 `onChange` 都存入历史栈，而是每隔 1-2 秒存一个检查点（Checkpoint），避免历史栈被大量微操作填满

**实现方案：**

```typescript
// store/historyStore.ts
import { produce, enablePatches } from 'immer';

enablePatches();

interface HistoryState {
  past: Patch[][];        // 过去的 Patch 栈（差分存储）
  present: CanvasState;   // 当前完整状态
  future: Patch[][];      // 未来的 Patch 栈（redo 用）
}

// 操作流程：
// 1. 用户执行操作 → produce(state, draft => { ... 操作 }, (patches) => { push patches 到 past })
// 2. Ctrl+Z → applyPatches(present, past.pop().reverse()) → 新 present
// 3. Ctrl+Y → applyPatches(present, future.pop()) → 新 present

// 输入节流：打字时每 1.5s 存一个 Checkpoint
let inputCheckpointTimer: NodeJS.Timeout;
function onContentChange(content: string) {
  clearTimeout(inputCheckpointTimer);
  inputCheckpointTimer = setTimeout(() => {
    pushHistoryPatch({ type: 'content', content });
  }, 1500);
}
```

### 4.6 错误边界与容错

专业级应用和玩具的分水岭，确保创作数据不丢失。

**错误边界策略：**

- `App.tsx` 顶层 Error Boundary：捕获路由级错误，展示全局错误页面
- `EditorPage` 级 Error Boundary：捕获画布编辑器错误，展示"编辑器异常"提示
- 崩溃恢复：Error Boundary 触发时，从 localStorage 读取最近一次自动保存的草稿，提示"自动保存的草稿已恢复"

**离线与网络异常：**

- **离线提示**：监听 `navigator.onLine`，网络断开时在画布顶部显示离线提示条
- **本地草稿自动保存**：利用 localStorage 或 IndexedDB 做本地草稿箱，即使浏览器崩溃，刷新后也能恢复未提交的内容
- **离线队列**：用户在离线时的操作（如新建节点）先存入本地队列，网络恢复后自动重放这些操作
- **本地优先策略**：拖拽/编辑时只更新 Zustand 本地状态，UI 立即响应（丝滑）；防抖结束后再调用 API 同步到后端；如果网络失败，UI 保持不动，提示"保存失败"，但允许用户继续操作

---

## 5 API 对接策略

### 5.1 认证与拦截器

**对接接口：** `/auth/login`, `/auth/refresh`

**Token 管理：**

- 登录成功后，`access_token` 存入内存（Zustand），`refresh_token` 存入 `localStorage`
- 请求拦截器自动注入 `Authorization: Bearer <token>`
- 响应拦截器处理 Token 过期：

```
401 错误 → 自动调用 /auth/refresh → 刷新成功 → 重试原请求（队列机制）
         → 刷新失败 → 清除 Token → 跳转登录页

403 错误 → 跳转到无权访问页面

409 错误 → 提示"数据已过期，请刷新后重试" → 自动拉取最新版本
```

**请求队列机制：** 当多个请求同时收到 401 时，只发起一次 refresh 请求，其余请求排队等待，避免重复刷新。

### 5.2 画布数据流

这是最核心的对接部分，需要处理树形结构和画布位置的映射。

#### 5.2.1 加载画布

**API：** `GET /projects/{id}/dashboard`

**数据处理流程：**

```
后端返回:
  node_tree (嵌套 JSON)
  canvas_state (JSONB: viewport + node_positions + connections)

前端处理:
  1. canvasAdapter.adaptCanvasToReactFlow(nodeTree, canvasState)
  2. 递归展开 node_tree → React Flow 的 nodes 数组
  3. 从 canvasState.node_positions 注入 x, y 坐标
  4. 从 canvasState.connections 映射为 React Flow 的 edges 数组
  5. 设置 canvasState.viewport 为初始视口
  6. 渲染画布
```

**适配器实现（纯函数，方便单元测试）：**

```typescript
// services/canvasAdapter.ts

interface CanvasState {
  viewport: { x: number; y: number; zoom: number };
  node_positions: Record<string, { x: number; y: number }>;
  connections: Array<{
    id: string;
    source: string;
    target: string;
    label?: string;
  }>;
}

// 正向适配：后端数据 → React Flow
function adaptCanvasToReactFlow(
  nodeTree: NodeTree[],
  canvasState: CanvasState
): { nodes: RFNode[]; edges: RFEdge[] } {
  // nodes: 从 nodeTree 递归展开 + 注入 canvasState.node_positions 坐标
  // edges: 从 canvasState.connections 映射为 React Flow edges
}

// 反向适配：React Flow → 后端数据（保存时用到）
function adaptReactFlowToCanvas(
  nodes: RFNode[],
  edges: RFEdge[],
  viewport: Viewport
): CanvasState {
  // node_positions: 从 nodes 提取 id → { x, y }
  // connections: 从 edges 映射为 { id, source, target, label }
  // viewport: 直接使用
}
```

#### 5.2.2 保存画布

**API：** `PUT /projects/{id}/canvas`

**防抖保存策略：**

| 操作 | 触发时机 | 防抖时间 | 说明 |
|------|---------|---------|------|
| 拖拽节点 | `onNodesChange` (position) | 500ms | 合并多次位置变更后一次性提交 |
| 编辑内容 | 输入框 `onBlur`（失焦时） | 无防抖 | 失焦即保存，避免频繁请求 |
| 视口缩放 | `onMoveEnd` (viewport) | 1000ms | 缩放操作通常很频繁 |
| 连线变更 | `onEdgesChange` / `onConnect` | 300ms | 新建/删除连线 |

**本地优先策略：**

```
用户操作 → 更新 Zustand 本地状态 → UI 立即响应（丝滑）
         → 防抖计时器启动
         → 计时器结束 → 调用 API 同步到后端
         → 成功 → 无提示（静默保存）
         → 失败 → Toast 提示"保存失败"，但用户可继续操作
         → 离线 → 存入离线队列，网络恢复后自动重放
```

#### 5.2.4 父子节点拖拽跟随策略

**问题**：`node_tree` 是嵌套结构，但画布位置存储在 `canvas_state.node_positions` 中。React Flow 展平后不知道父子关系，拖动父节点时子节点不会自动跟随。

**方案：前端计算 + 批量更新**

在 `onNodesChange` 钩子中，监听到父节点位置变化时，递归计算所有子节点的新坐标：

```typescript
// hooks/useCanvas.ts
function handleNodesChange(changes: NodeChange[]) {
  for (const change of changes) {
    if (change.type === 'position' && change.dragging === false) {
      // 拖拽结束，计算子节点偏移
      const nodeId = change.id;
      const oldPos = prevPositions[nodeId];
      const newPos = change.position;
      const dx = newPos.x - oldPos.x;
      const dy = newPos.y - oldPos.y;

      if (dx !== 0 || dy !== 0) {
        // 递归查找所有子节点，批量偏移
        const childIds = getDescendantIds(nodeId, nodeTree);
        const updates = childIds.map(id => ({
          id,
          position: {
            x: positions[id].x + dx,
            y: positions[id].y + dy,
          },
        }));
        // 批量更新位置（Zustand 本地状态 + 防抖保存）
        batchUpdatePositions([{ id: nodeId, position: newPos }, ...updates]);
      }
    }
  }
}
```

**性能优化**：拖拽过程中（`dragging === true`）使用 `requestAnimationFrame` 节流更新子节点位置，避免卡顿；拖拽结束后（`dragging === false`）才触发防抖保存 API。

#### 5.2.3 节点操作

**API：** `POST /nodes`, `PUT /nodes/{id}`, `DELETE /nodes/{id}`

**乐观更新策略：**

- 创建节点：前端立即在画布上添加节点（临时 ID），API 成功后替换为服务端返回的真实 ID
- 更新节点：前端立即更新 UI，API 成功后静默确认；API 返回 409 版本冲突时，提示用户刷新
- 删除节点：前端立即从画布移除（含子节点），API 失败时回滚恢复

**乐观锁对接：**

```typescript
// 更新节点时必须携带 version
async function updateNode(id: string, data: Partial<Node>, version: number) {
  const response = await api.put(`/nodes/${id}`, { ...data, version });
  // 成功 → 更新本地 version
  // 40901 → 提示"数据已被其他操作修改，请刷新后重试"
  //         → 自动拉取最新版本 GET /nodes/{id}
}
```

### 5.3 AI 任务实时通信

**WebSocket：** `WS /api/v1/ws/projects/{id}`

**连接管理：**

- 进入项目编辑页时建立 WebSocket 连接
- 离开编辑页时断开连接（`useEffect` cleanup）
- 连接断开时自动重连（指数退避：1s → 2s → 4s → 最大 30s）
- **Docker 环境地址配置**：前端运行在浏览器（宿主机），后端 WebSocket 运行在 Docker 容器内，地址不能写死为 `localhost`。通过环境变量区分：
  - 开发环境（`.env.development`）：`VITE_WS_URL=ws://localhost:8000/api/v1/ws`（Vite 代理转发）或 `ws://host.docker.internal:8000/api/v1/ws`（Mac/Win）、`ws://172.17.0.1:8000/api/v1/ws`（Linux）
  - 生产环境：从 `window.location` 自动推导 WebSocket 地址，无需手动配置

**消息处理：**

| 消息类型 | 处理逻辑 |
|---------|---------|
| `ai_task_progress` | 更新画布上对应节点的进度条或打字机文字预览（**使用 Buffer 机制**，见下方说明） |
| `ai_task_update` (success) | 主动拉取最新节点数据 `GET /nodes/{id}`，替换占位节点，**进行完整 Markdown 渲染** |
| `ai_task_update` (failed) | 占位节点显示错误状态，提供"重试"按钮 |
| `export_done` | 弹出下载按钮或自动触发下载 |

**降级方案：**

如果 WebSocket 不可用（如某些网络环境限制），前端自动降级为轮询：

```typescript
// hooks/useAI.ts
const pollTaskStatus = async (taskId: string) => {
  const result = await aiService.getTaskStatus(taskId);
  if (result.status === 'success') {
    // 拉取最新节点数据
  } else if (result.status === 'failed') {
    // 显示错误
  } else {
    // 继续轮询，间隔 2s
    setTimeout(() => pollTaskStatus(taskId), 2000);
  }
};
```

**流式渲染 Buffer 机制（防闪烁）：**

```typescript
// hooks/useAI.ts — 流式渲染 Buffer
const streamBuffer = useRef('');
const renderTimer = useRef<NodeJS.Timeout>();

function onStreamChunk(chunk: string) {
  streamBuffer.current += chunk;

  // 按标点符号切分：只在完整句子时才更新 DOM
  const lastPunctuation = streamBuffer.current.match(/[。！？\n]$/);
  if (lastPunctuation) {
    clearTimeout(renderTimer.current);
    renderTimer.current = setTimeout(() => {
      updatePreviewNode(streamBuffer.current); // 纯文本渲染，不解析 Markdown
      streamBuffer.current = '';
    }, 50); // 50ms 微延迟，合并快速到达的多个 chunk
  }
}

function onStreamComplete(fullText: string) {
  clearTimeout(renderTimer.current);
  // 流式结束，进行完整 Markdown 渲染
  updatePreviewNode(fullText, { renderMarkdown: true });
  streamBuffer.current = '';
}
```

**设计要点：**
- 流式期间使用**纯文本渲染**，避免未闭合的 Markdown 标签（如 `**加粗` 没有 `**`）导致页面崩坏
- `onComplete` 阶段切换为**完整 Markdown 渲染**，确保最终展示效果
- Buffer 按**句子级标点**（句号、感叹号、问号、换行）切分，而非逐字更新，减少 DOM 操作频率

### 5.4 导出功能

**API：** `POST /projects/{id}/export`, `GET /exports/{task_id}/download`

**流程：**

```
用户点击"导出 PDF" → 调用 POST /projects/{id}/export（异步任务）
                  → 显示"正在生成..."进度提示
                  → WebSocket 推送 export_done（含 download_url）
                  → 自动触发下载（window.open(download_url)）
                  → 或弹出下载按钮让用户手动点击
```

**Blob 下载处理：**

```typescript
// services/exportService.ts
async function downloadExport(taskId: string, filename: string) {
  const response = await api.get(`/exports/${taskId}/download`, {
    responseType: 'blob',  // [关键] 必须设置 blob，否则解析为 JSON 会报错
  });
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
```

---

## 6 TypeScript 类型定义

### 6.1 与后端对齐的类型

```typescript
// types/api.ts — 通用 API 响应
interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  request_id?: string;
}

// types/node.ts — 节点类型（与后端 Node Schema 对齐）
type NodeType = 'outline' | 'act' | 'episode' | 'script' | 'shot' | 'character' | 'scene';
type AIStatus = 'none' | 'pending' | 'generating' | 'done' | 'failed';

interface Node {
  id: string;           // [关键] UUID，必须为 string，不可转为 number
  project_id: string;
  parent_id: string | null;
  type: NodeType;
  title: string;
  sort_order: number;
  content: Record<string, any>;  // JSONB，按 type 不同结构不同
  meta: Record<string, any>;     // 系统技术数据
  version: number;               // [关键] 乐观锁版本号
  ai_status: AIStatus;
  created_at: string;    // [关键] UTC 时间，前端展示时需转时区
  updated_at: string;
}

// types/canvas.ts — 画布状态（与后端 canvas_state JSONB 对齐）
interface CanvasState {
  viewport: { x: number; y: number; zoom: number };
  node_positions: Record<string, { x: number; y: number }>;
  connections: Array<{
    id: string;
    source: string;
    target: string;
    label?: string;
  }>;
}

// types/ai.ts — AI 任务类型
interface AITask {
  id: string;
  project_id: string;
  node_id: string;
  task_type: 'generate_children' | 'polish' | 'translate_prompt';
  task_status: 'pending' | 'running' | 'success' | 'failed' | 'waiting_poll';
  input_summary?: string;
  error_message?: string;
  duration_ms?: number;
  created_at: string;
  finished_at?: string;
}
```

### 6.2 类型安全注意事项

| 注意事项 | 说明 |
|---------|------|
| UUID 类型 | 后端使用 UUID 主键，前端 `id` 字段必须定义为 `string`，传输中不可被意外转为 number |
| 时间戳 | 后端返回 UTC 时间（如 `2026-04-28T10:00:00Z`），前端展示时使用 `date-fns` 的 `formatDistanceToNow` 或 `format` 转为用户本地时区 |
| JSONB content | 使用 TypeScript discriminated union 按 `type` 区分 content 结构，获得类型提示 |
| API 错误码 | 定义 `ErrorCode` 枚举，与后端错误码规范对齐（400xx/401xx/403xx/409xx/500xx） |

---

## 7 关键交互细节 (Gotchas)

### 7.1 数据类型一致性

- 后端 UUID → 前端 `string`：确保在 URL 参数、请求体、响应解析中不被意外转换
- 后端 UTC 时间 → 前端本地时区：统一使用 `date-fns-tz` 进行时区转换
- 后端 JSONB → 前端 TypeScript：使用 discriminated union 提供类型安全

### 7.2 乐观锁冲突处理

- 前端更新节点时必须携带当前 `version`
- 后端返回 `40901` 时：
  - 方案 A：提示"数据已过期，请刷新后重试"，用户手动刷新
  - 方案 B（推荐）：自动拉取最新版本，尝试智能合并，合并失败再提示用户

### 7.3 大文件下载 Blob 处理

- 下载 PDF/Excel 时，`fetch` 请求必须设置 `responseType: 'blob'`
- 否则浏览器会尝试将二进制数据解析为 JSON，导致报错
- 下载完成后及时调用 `URL.revokeObjectURL()` 释放内存

### 7.4 Mock 数据策略

- 后端 API 开发完成前，使用 `vite-plugin-mock` 模拟接口
- Mock 数据结构直接复用后端设计文档中的 JSON 示例
- 联调时只需关闭 mock 插件，无需修改业务代码

### 7.5 性能优化清单

| 场景 | 优化策略 |
|------|---------|
| 大量节点渲染 | React Flow 内置虚拟化 + 按需渲染 |
| 资源池列表 | `@tanstack/react-virtual` 虚拟滚动 |
| 频繁画布操作 | Zustand 细粒度订阅 + React Forget 编译优化 |
| API 请求去重 | TanStack Query 内置去重 + staleTime 配置 |
| 画布状态保存 | 防抖 + 本地优先 + 离线队列 |
| AI 流式渲染 | WebSocket + requestAnimationFrame 节流 |

---

## 8 开发路线图

| 阶段 | 目标 | 前端交付物 |
|------|------|-----------|
| **第一阶段：原型验证** | 实现画布渲染、节点 CRUD、资源池、画布状态持久化 | React Flow 画布 + 节点编辑 + 资源拖拽 + 防抖保存 + Undo/Redo |
| **第二阶段：AI 接入** | 实现 AI 生成面板、流式渲染、WebSocket 实时通信 | AI 工具栏 + 占位节点 + WebSocket 进度推送 + 降级轮询 |
| **第三阶段：交互与交付** | 优化拖拽体验、错误边界、离线恢复、导出功能 | Error Boundary + 离线草稿 + 导出下载 + 自动布局 + 性能优化 |

---

## 附录 A：前后端接口对照表

| 前端 Hook / Service | 后端 API | 方法 |
|---------------------|---------|------|
| `authService.login()` | `/auth/login` | POST |
| `authService.register()` | `/auth/register` | POST |
| `authService.refresh()` | `/auth/refresh` | POST |
| `projectService.getList()` | `/projects` | GET |
| `projectService.create()` | `/projects` | POST |
| `projectService.getDashboard()` | `/projects/{id}/dashboard` | GET |
| `projectService.saveCanvas()` | `/projects/{id}/canvas` | PUT |
| `nodeService.create()` | `/projects/{id}/nodes` | POST |
| `nodeService.getTree()` | `/projects/{id}/nodes/tree` | GET |
| `nodeService.update()` | `/nodes/{id}` | PUT |
| `nodeService.delete()` | `/nodes/{id}` | DELETE |
| `nodeService.move()` | `/nodes/{id}/move` | PATCH |
| `nodeService.getResources()` | `/nodes/{id}/resources` | GET |
| `nodeService.addResource()` | `/nodes/{id}/resources` | POST |
| `aiService.generate()` | `/ai/generate` | POST |
| `aiService.getTaskStatus()` | `/ai/tasks/{task_id}` | GET |
| `useWebSocket()` | `WS /ws/projects/{id}` | WebSocket |
| `exportService.export()` | `/projects/{id}/export` | POST |
| `exportService.download()` | `/exports/{task_id}/download` | GET |
