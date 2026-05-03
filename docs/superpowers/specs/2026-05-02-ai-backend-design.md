
# AI 后端接入设计文档

**日期**: 2026-05-02
**状态**: 设计中
**版本**: 1.0

---

## 1. 设计概述

本文档定义了 AI 辅助编剧工作台的 AI 后端接入方案，采用 SSE + Celery 混合架构，Mock Provider 优先开发。

---

## 2. 核心架构

### 2.1 分层设计

```
┌─────────────────────────────────────────────────────────┐
│                    Router 层                          │
│   /api/v1/ai/generate 接收请求                        │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│              Orchestrator 层                          │
│  ┌─────────────────┐ ┌───────────────────────────────┐ │
│  │   generate_     │ │   polish/text_               │ │
│  │   children_     │ │   translate_                  │ │
│  │   task(Celery)  │ │   tasks(SSE)                 │ │
│  └─────────────────┘ └───────────────────────────────┘ │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│            Context Builder                            │
│  - 当前节点（基准）                                   │
│  - 引用节点（连线拓扑）                              │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│          Prompt Template Engine                       │
│  Jinja2 模板，支持热更新                              │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│              AI Provider 抽象层                        │
│  ┌─────────────────┐ ┌───────────────────────────────┐ │
│  │  MockProvider   │ │  OpenAIProvider(后续)          │ │
│  └─────────────────┘ └───────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### 2.2 任务执行策略

| 任务类型 | 执行方式 | 说明 |
|---------|---------|------|
| `generate_children` | Celery 异步 | 可能一次创建多个节点，后台处理 |
| `polish` | SSE 流式 | 快速响应，几秒内完成 |
| `translate_prompt` | SSE 流式 | 快速响应，几秒内完成 |

---

## 3. Context Builder

### 3.1 设计目标

Context Builder 负责从数据库收集 AI 生成所需的上下文，组装成结构化对象。

### 3.2 核心逻辑

```python
def build_context(node_id: str) -&gt; dict:
    """
    构建 AI 生成所需的上下文
    1. 始终收集：当前节点内容（基准）
    2. 查询连线：从 canvas_state.connections 收集引用节点
    """
    context = {
        "current_node": get_node_data(node_id),
        "referenced_nodes": []
    }
    
    # 查询所有指向当前节点的连线
    connections = get_incoming_connections(node_id)
    for conn in connections:
        referenced_node = get_node_data(conn.source)
        context["referenced_nodes"].append(referenced_node)
    
    return context
```

### 3.3 使用场景

| 场景 | 上下文组成 |
|------|-----------|
| 自我优化（润色/翻译） | 仅当前节点 |
| 引用生成（多个节点组合） | 当前节点 + 引用节点（连线拓扑） |

---

## 4. Prompt 模板系统

### 4.1 目录结构

```
backend/app/modules/ai/prompts/
├── generate_children/
│   ├── outline_to_act.j2
│   ├── act_to_episode.j2
│   ├── episode_to_script.j2
│   └── script_to_shot.j2
├── polish/
│   ├── script_polish.j2
│   └── shot_polish.j2
└── translate/
    └── shot_to_prompt.j2
```

### 4.2 模板示例

```jinja2
{# prompts/generate_children/act_to_episode.j2 #}
根据以下信息生成{{ count }}集分集：

当前分幕：{{ current_node.title }}
{% if current_node.content.summary %}
分幕摘要：{{ current_node.content.summary }}
{% endif %}

{% if referenced_nodes %}
引用内容：
{% for node in referenced_nodes %}
- {{ node.title }}: {{ node.content.summary or '' }}
{% endfor %}
{% endif %}

请生成结构化的分集内容。
```

---

## 5. AI Provider 抽象

### 5.1 基类接口

```python
from abc import ABC, abstractmethod
from typing import AsyncGenerator, Generator

class BaseAIProvider(ABC):
    @abstractmethod
    def generate(self, prompt: str) -&gt; str:
        """同步生成完整文本"""
        pass
    
    @abstractmethod
    def generate_stream(self, prompt: str) -&gt; Generator[str, None, None]:
        """流式生成文本"""
        pass
    
    @abstractmethod
    async def agenerate_stream(self, prompt: str) -&gt; AsyncGenerator[str, None]:
        """异步流式生成文本"""
        pass
```

### 5.2 MockProvider 行为

Mock Provider 根据节点类型生成随机内容：

| 目标节点类型 | 生成内容 |
|-------------|---------|
| `act` | 分幕摘要，如"第二幕：复仇计划展开" |
| `episode` | 分集梗概，如"第4集：男主找到证据" |
| `script` | 简单的对话剧本 |
| `shot` | 分镜描述 + 英文提示词 |

---

## 6. API 设计

### 6.1 生成接口

```
POST /api/v1/ai/generate
Content-Type: application/json

{
    "node_id": "uuid",
    "action": "generate_children|polish|translate_prompt",
    "action_params": {
        "child_type": "episode",  // generate_children 专用
        "count": 3                // generate_children 专用
    }
}
```

### 6.2 SSE 响应（polish/translate）

```
data: {"type": "progress", "message": "正在润色..."}
data: {"type": "progress", "message": "润色完成"}
data: {"type": "complete", "node_id": "uuid"}
```

### 6.3 Celery 响应（generate_children）

```
HTTP 202 Accepted
{
    "status": "pending",
    "task_id": "celery-task-uuid"
}
```

---

## 7. Celery 异步任务

### 7.1 任务流程

```python
# tasks/generate_tasks.py
@celery.task(bind=True)
def generate_children_task(self, node_id: str, child_type: str, count: int):
    """
    1. 构建上下文
    2. 选择 Prompt 模板
    3. 调用 AI Provider
    4. 解析结果并创建节点
    5. 更新 ai_task_logs
    """
    pass
```

---

## 8. 结果存储

采用方案 A：结果写回数据库

| 数据项 | 存储位置 |
|--------|---------|
| 任务状态 | `ai_task_logs.status` |
| 生成的节点 | `nodes` 表 |
| 结果节点 ID | `ai_task_logs.result_node_ids` |

---

## 9. 文件结构

```
backend/app/modules/ai/
├── __init__.py
├── router.py                    # API 路由
├── orchestrator.py              # 任务编排
├── context_builder.py           # 上下文组装
├── providers/
│   ├── __init__.py
│   ├── base.py                  # Provider 抽象基类
│   └── mock.py                  # Mock Provider
├── prompts/
│   ├── generate_children/
│   │   ├── outline_to_act.j2
│   │   ├── act_to_episode.j2
│   │   ├── episode_to_script.j2
│   │   └── script_to_shot.j2
│   ├── polish/
│   │   ├── script_polish.j2
│   │   └── shot_polish.j2
│   └── translate/
│       └── shot_to_prompt.j2
└── tasks/
    ├── __init__.py
    └── generate_tasks.py         # Celery 异步任务
```

---

## 10. 数据库表补充

`ai_task_logs` 表结构：

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| project_id | UUID | 项目 ID |
| node_id | UUID | 目标节点 ID |
| task_type | VARCHAR | generate_children\|polish\|translate_prompt |
| task_status | VARCHAR | pending\|running\|success\|failed |
| celery_task_id | VARCHAR | Celery 任务 ID |
| result_node_ids | UUID[] | 生成的节点 ID 列表 |
| error_message | TEXT | 失败时的错误信息 |
| request_id | VARCHAR | 链路追踪 ID |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

---

## 11. 实施计划

1. 创建 AI Provider 抽象层 + MockProvider
2. 实现 Context Builder
3. 实现 Prompt 模板系统
4. 实现 Orchestrator（SSE + Celery）
5. 更新 Router API
6. 实现 Celery 异步任务
7. 补充数据库表

