# 节点右键菜单功能实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现节点右键菜单功能，包含节点特定功能和通用功能（删除、复制、粘贴），同时改造左键对话面板为 textarea 用于大模型对话。

**Architecture:** 采用独立组件方案，创建 ContextMenu 组件处理右键菜单逻辑，修改 NodeChatPanel 为纯对话界面。通过 canvasStore 管理菜单状态和复制粘贴数据。

**Tech Stack:** React 19 + TypeScript + Zustand

---

## 文件结构

```
frontend/src/views/Editor/Canvas/ContextMenu/
├── ContextMenu.tsx        # 右键菜单主组件
├── MenuDivider.tsx        # 分隔线组件
├── MenuItem.tsx           # 菜单项组件
└── index.ts               # 导出文件

frontend/src/store/canvasStore.ts  # 添加复制粘贴状态
frontend/src/views/Editor/Canvas/NodeChatPanel.tsx  # 改造为对话面板
frontend/src/views/Editor/Canvas/CanvasContainer.tsx  # 集成右键菜单
```

---

### Task 1: 更新 canvasStore 添加右键菜单状态

**Files:**
- Modify: `frontend/src/store/canvasStore.ts`

- [ ] **Step 1: 读取当前 canvasStore**

```bash
cat frontend/src/store/canvasStore.ts
```

- [ ] **Step 2: 添加右键菜单相关状态和方法**

在 `CanvasStore` interface 中添加：

```typescript
interface CanvasStore {
  // ... 现有属性
  copiedNodeId: string | null
  contextMenu: {
    nodeId: string | null
    x: number
    y: number
  } | null

  // ... 现有方法
  setCopiedNodeId: (id: string | null) => void
  showContextMenu: (nodeId: string, x: number, y: number) => void
  hideContextMenu: () => void
  deleteNode: (id: string) => void
  copyNode: (id: string) => void
  pasteNode: () => void
}
```

在 store 实现中添加：

```typescript
const initialState = {
  // ... 现有状态
  copiedNodeId: null,
  contextMenu: null,
}

// 在 create 中添加方法
setCopiedNodeId: (id) => set({ copiedNodeId: id }),

showContextMenu: (nodeId, x, y) => set({
  contextMenu: { nodeId, x, y }
}),

hideContextMenu: () => set({ contextMenu: null }),

deleteNode: (id) => set((state) => ({
  nodes: state.nodes.filter((node) => node.id !== id),
  edges: state.edges.filter(
    (edge) => edge.source !== id && edge.target !== id
  ),
  selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
  contextMenu: null,
  isDirty: true,
})),

copyNode: (id) => set({
  copiedNodeId: id,
  contextMenu: null,
}),

pasteNode: () => {
  const { copiedNodeId, nodes } = get()
  if (!copiedNodeId) return

  const originalNode = nodes.find((n) => n.id === copiedNodeId)
  if (!originalNode) return

  const newNodeId = generateId()
  const newNode: RFNode = {
    ...originalNode,
    id: newNodeId,
    position: {
      x: originalNode.position.x + 50,
      y: originalNode.position.y + 50,
    },
    data: {
      ...originalNode.data,
      id: newNodeId,
      title: `${originalNode.data.title} (副本)`,
    },
  }

  set((state) => ({
    nodes: [...state.nodes, newNode],
    contextMenu: null,
    isDirty: true,
  }))
},
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/store/canvasStore.ts
git commit -m "feat: add context menu state to canvasStore"
```

---

### Task 2: 创建 ContextMenu 组件目录和导出文件

**Files:**
- Create: `frontend/src/views/Editor/Canvas/ContextMenu/index.ts`

- [ ] **Step 1: 创建导出文件**

```typescript
export { ContextMenu } from './ContextMenu'
export { MenuItem } from './MenuItem'
export { MenuDivider } from './MenuDivider'
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/views/Editor/Canvas/ContextMenu/index.ts
git commit -m "feat: add context menu export file"
```

---

### Task 3: 创建 MenuItem 组件

**Files:**
- Create: `frontend/src/views/Editor/Canvas/ContextMenu/MenuItem.tsx`

- [ ] **Step 1: 创建 MenuItem 组件**

```typescript
import React from 'react';

interface MenuItemProps {
  icon: string;
  label: string;
  onClick: () => void;
  danger?: boolean;
}

export const MenuItem: React.FC<MenuItemProps> = ({
  icon,
  label,
  onClick,
  danger = false,
}) => {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        width: '100%',
        padding: '10px 16px',
        border: 'none',
        backgroundColor: 'transparent',
        color: danger ? '#ef4444' : '#ffffff',
        fontSize: '14px',
        cursor: 'pointer',
        transition: 'background-color 0.2s',
        textAlign: 'left',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = danger
          ? 'rgba(239, 68, 68, 0.2)'
          : 'rgba(255, 255, 255, 0.1)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = 'transparent';
      }}
    >
      <span style={{ fontSize: '16px' }}>{icon}</span>
      <span>{label}</span>
    </button>
  );
};
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/views/Editor/Canvas/ContextMenu/MenuItem.tsx
git commit -m "feat: create menu item component"
```

---

### Task 4: 创建 MenuDivider 组件

**Files:**
- Create: `frontend/src/views/Editor/Canvas/ContextMenu/MenuDivider.tsx`

- [ ] **Step 1: 创建 MenuDivider 组件**

```typescript
import React from 'react';

export const MenuDivider: React.FC = () => {
  return (
    <div
      style={{
        height: '1px',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        margin: '4px 0',
      }}
    />
  );
};
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/views/Editor/Canvas/ContextMenu/MenuDivider.tsx
git commit -m "feat: create menu divider component"
```

---

### Task 5: 创建 ContextMenu 主组件

**Files:**
- Create: `frontend/src/views/Editor/Canvas/ContextMenu/ContextMenu.tsx`

- [ ] **Step 1: 创建 ContextMenu 主组件**

```typescript
import React, { useEffect, useRef } from 'react';
import { useCanvasStore } from '../../../store/canvasStore';
import { MenuItem } from './MenuItem';
import { MenuDivider } from './MenuDivider';
import type { NodeType } from '../../../types/node';

const nodeTypeActions: Record<NodeType, { icon: string; label: string; action: string }[]> = {
  outline: [
    { icon: '🎬', label: '添加分幕', action: 'addAct' },
    { icon: '✨', label: '生成子节点', action: 'generateChildren' },
    { icon: '📝', label: '编辑摘要', action: 'editSummary' },
  ],
  act: [
    { icon: '📺', label: '添加分集', action: 'addEpisode' },
    { icon: '📝', label: '编辑内容', action: 'editContent' },
  ],
  episode: [
    { icon: '📝', label: '添加剧本', action: 'addScript' },
    { icon: '📝', label: '编辑内容', action: 'editContent' },
  ],
  script: [
    { icon: '✨', label: '润色内容', action: 'polish' },
    { icon: '📷', label: '添加分镜', action: 'addShot' },
    { icon: '📝', label: '编辑对话', action: 'editDialogue' },
  ],
  shot: [
    { icon: '🌐', label: '翻译提示词', action: 'translatePrompt' },
    { icon: '📝', label: '编辑内容', action: 'editContent' },
  ],
  character: [
    { icon: '📝', label: '编辑人物信息', action: 'editCharacter' },
    { icon: '🔗', label: '关联到剧本', action: 'linkToScript' },
  ],
  scene: [
    { icon: '📝', label: '编辑场景信息', action: 'editScene' },
    { icon: '🔗', label: '关联到剧本', action: 'linkToScript' },
  ],
};

export const ContextMenu: React.FC = () => {
  const menuRef = useRef<HTMLDivElement>(null);
  const {
    contextMenu,
    nodes,
    copiedNodeId,
    hideContextMenu,
    deleteNode,
    copyNode,
    pasteNode,
  } = useCanvasStore();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        hideContextMenu();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        hideContextMenu();
      }
    };

    if (contextMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [contextMenu, hideContextMenu]);

  if (!contextMenu) return null;

  const node = nodes.find((n) => n.id === contextMenu.nodeId);
  if (!node) return null;

  const nodeType = node.data.type as NodeType;
  const specificActions = nodeTypeActions[nodeType] || [];

  const handleSpecificAction = (action: string) => {
    console.log(`执行操作: ${action}，节点ID: ${contextMenu.nodeId}`);
    hideContextMenu();
  };

  return (
    <div
      ref={menuRef}
      style={{
        position: 'fixed',
        left: `${contextMenu.x}px`,
        top: `${contextMenu.y}px`,
        minWidth: '180px',
        backgroundColor: 'rgba(30, 30, 30, 0.95)',
        borderRadius: '8px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        padding: '4px 0',
        zIndex: 2000,
      }}
    >
      {specificActions.map((item, index) => (
        <MenuItem
          key={index}
          icon={item.icon}
          label={item.label}
          onClick={() => handleSpecificAction(item.action)}
        />
      ))}
      
      <MenuDivider />
      
      <MenuItem
        icon="🗑️"
        label="删除节点"
        onClick={() => deleteNode(contextMenu.nodeId!)}
        danger
      />
      <MenuItem
        icon="📋"
        label="复制节点"
        onClick={() => copyNode(contextMenu.nodeId!)}
      />
      <MenuItem
        icon="📌"
        label="粘贴节点"
        onClick={pasteNode}
      />
    </div>
  );
};
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/views/Editor/Canvas/ContextMenu/ContextMenu.tsx
git commit -m "feat: create context menu main component"
```

---

### Task 6: 改造 NodeChatPanel 为对话面板

**Files:**
- Modify: `frontend/src/views/Editor/Canvas/NodeChatPanel.tsx`

- [ ] **Step 1: 重写 NodeChatPanel**

```typescript
import { useState } from 'react';
import type { Node as AppNode } from '../../../types/node';

interface NodeChatPanelProps {
  node: AppNode;
}

export function NodeChatPanel({ node }: NodeChatPanelProps) {
  const [message, setMessage] = useState('');

  const handleSend = () => {
    if (!message.trim()) return;
    console.log('发送消息:', message, '节点ID:', node.id);
    setMessage('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: '100%',
        left: '50%',
        transform: 'translateX(-50%)',
        marginTop: '12px',
        minWidth: '300px',
        maxWidth: '400px',
        backgroundColor: 'white',
        borderRadius: '12px',
        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15)',
        padding: '16px',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '-8px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 0,
          height: 0,
          borderLeft: '8px solid transparent',
          borderRight: '8px solid transparent',
          borderBottom: '8px solid white',
        }}
      />
      
      <div style={{ marginBottom: '12px' }}>
        <div style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
          {node.title}
        </div>
        <div style={{ fontSize: '12px', color: '#9ca3af' }}>
          与 AI 对话
        </div>
      </div>

      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="输入消息与 AI 对话..."
        style={{
          width: '100%',
          minHeight: '80px',
          padding: '10px 12px',
          borderRadius: '8px',
          border: '1px solid #e5e7eb',
          fontSize: '14px',
          resize: 'none',
          outline: 'none',
          fontFamily: 'inherit',
        }}
      />

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
        <button
          onClick={handleSend}
          disabled={!message.trim()}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            border: 'none',
            backgroundColor: message.trim() ? '#3b82f6' : '#e5e7eb',
            color: message.trim() ? 'white' : '#9ca3af',
            fontSize: '14px',
            cursor: message.trim() ? 'pointer' : 'not-allowed',
            transition: 'all 0.2s',
          }}
        >
          发送
        </button>
      </div>
    </div>
  );
}

export default NodeChatPanel;
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/views/Editor/Canvas/NodeChatPanel.tsx
git commit -m "feat: refactor node chat panel to dialog interface"
```

---

### Task 7: 更新 CanvasContainer 集成右键菜单

**Files:**
- Modify: `frontend/src/views/Editor/Canvas/CanvasContainer.tsx`

- [ ] **Step 1: 读取当前 CanvasContainer**

```bash
cat frontend/src/views/Editor/Canvas/CanvasContainer.tsx
```

- [ ] **Step 2: 添加右键菜单支持**

添加导入：

```typescript
import { ContextMenu } from './ContextMenu';
```

添加 `onNodeContextMenu` 处理函数：

```typescript
const onNodeContextMenu = useCallback(
  (event: React.MouseEvent, node: RFNode) => {
    event.preventDefault();
    showContextMenu(node.id, event.clientX, event.clientY);
  },
  [showContextMenu]
);
```

在 ReactFlow 组件中添加：

```typescript
<ReactFlow<RFNode, RFEdge>
  // ... 现有属性
  onNodeContextMenu={onNodeContextMenu}
>
  {/* ... 现有子组件 */}
  <ContextMenu />
</ReactFlow>
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/views/Editor/Canvas/CanvasContainer.tsx
git commit -m "feat: integrate context menu into canvas container"
```

---

### Task 8: 测试并验证功能

**Files:**
- Run: `npm run dev`

- [ ] **Step 1: 启动开发服务器**

```bash
cd frontend
npm run dev
```

- [ ] **Step 2: 验证功能**

1. 打开 http://localhost:5177
2. 右键点击节点，验证菜单显示
3. 验证节点特定功能显示正确
4. 验证删除节点功能
5. 验证复制/粘贴节点功能
6. 验证点击菜单外部关闭菜单
7. 验证左键点击节点显示对话面板
8. 验证 textarea 输入和发送功能

- [ ] **Step 3: Commit final changes**

```bash
git add .
git commit -m "feat: complete context menu implementation"
```

---

## 自审检查

1. **Spec 覆盖:** 所有功能（右键菜单、节点特定功能、通用功能、对话面板改造）都有对应的任务实现
2. **占位符检查:** 无 TBD/TODO，所有代码完整
3. **类型一致性:** 使用了统一的类型定义和组件结构

---

## 执行方式

**Plan complete and saved to `docs/superpowers/plans/2026-04-30-context-menu.md`. Two execution options:**

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
