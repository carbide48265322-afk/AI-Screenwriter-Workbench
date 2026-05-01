# 悬浮工具面板实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现一个悬浮工具面板，包含左侧垂直图标栏和右侧内容面板，支持添加节点、资源池和操作说明三个功能区域。

**Architecture:** 采用组件化设计，左侧为垂直图标栏（FloatingToolbar），右侧为内容面板（FloatingContent），通过状态管理切换显示不同功能区域。使用内联样式确保深色主题效果。

**Tech Stack:** React 19 + TypeScript + Zustand + Tailwind CSS

---

## 文件结构

```
frontend/src/views/Editor/FloatingPanel/
├── FloatingPanel.tsx      # 主容器组件
├── FloatingToolbar.tsx    # 左侧垂直图标栏
├── FloatingContent.tsx    # 右侧内容面板
├── AddNodeSection.tsx     # 添加节点功能区
├── ResourcePoolSection.tsx # 资源池功能区
├── HelpSection.tsx        # 操作说明功能区
└── index.ts               # 导出文件
```

---

### Task 1: 创建 FloatingPanel 目录和导出文件

**Files:**
- Create: `frontend/src/views/Editor/FloatingPanel/index.ts`

- [ ] **Step 1: 创建导出文件**

```typescript
export { FloatingPanel } from './FloatingPanel'
export { FloatingToolbar } from './FloatingToolbar'
export { FloatingContent } from './FloatingContent'
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/views/Editor/FloatingPanel/index.ts
git commit -m "feat: add floating panel export file"
```

---

### Task 2: 创建 FloatingToolbar 组件

**Files:**
- Create: `frontend/src/views/Editor/FloatingPanel/FloatingToolbar.tsx`

- [ ] **Step 1: 创建 FloatingToolbar 组件**

```typescript
import React from 'react';

type PanelType = 'addNode' | 'resources' | 'help' | null;

interface FloatingToolbarProps {
  activePanel: PanelType;
  onPanelChange: (panel: PanelType) => void;
}

export const FloatingToolbar: React.FC<FloatingToolbarProps> = ({
  activePanel,
  onPanelChange,
}) => {
  const tools = [
    { id: 'addNode' as PanelType, icon: '📝', label: '添加节点' },
    { id: 'resources' as PanelType, icon: '📦', label: '资源池' },
    { id: 'help' as PanelType, icon: '📖', label: '操作说明' },
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        padding: '12px',
        backgroundColor: 'rgba(30, 30, 30, 0.9)',
        borderRadius: '12px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
      }}
    >
      {tools.map((tool) => (
        <button
          key={tool.id}
          onClick={() => onPanelChange(activePanel === tool.id ? null : tool.id)}
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            border: 'none',
            backgroundColor: activePanel === tool.id ? '#3b82f6' : 'rgba(255, 255, 255, 0.1)',
            color: activePanel === tool.id ? 'white' : 'rgba(255, 255, 255, 0.7)',
            fontSize: '20px',
            cursor: 'pointer',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = activePanel === tool.id ? '#2563eb' : 'rgba(255, 255, 255, 0.2)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = activePanel === tool.id ? '#3b82f6' : 'rgba(255, 255, 255, 0.1)';
          }}
          title={tool.label}
        >
          {tool.icon}
        </button>
      ))}
    </div>
  );
};
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/views/Editor/FloatingPanel/FloatingToolbar.tsx
git commit -m "feat: create floating toolbar component"
```

---

### Task 3: 创建 AddNodeSection 组件

**Files:**
- Create: `frontend/src/views/Editor/FloatingPanel/AddNodeSection.tsx`

- [ ] **Step 1: 创建 AddNodeSection 组件**

```typescript
import React from 'react';
import { useCanvasStore } from '../../../store/canvasStore';
import { generateId } from '../../../lib/utils';
import type { NodeType } from '../../../types/node';

interface AddNodeSectionProps {
  onClose: () => void;
}

const nodeTypes: { type: NodeType; label: string; icon: string }[] = [
  { type: 'outline', label: '大纲', icon: '📋' },
  { type: 'act', label: '分幕', icon: '🎬' },
  { type: 'episode', label: '分集', icon: '📺' },
  { type: 'script', label: '剧本', icon: '📝' },
  { type: 'shot', label: '分镜', icon: '📷' },
  { type: 'character', label: '人物', icon: '👤' },
  { type: 'scene', label: '场景', icon: '🌍' },
];

export const AddNodeSection: React.FC<AddNodeSectionProps> = ({ onClose }) => {
  const addNode = useCanvasStore((state) => state.addNode);

  const handleAddNode = (type: NodeType) => {
    const newNode = {
      id: generateId(),
      type,
      position: { x: 200, y: 200 },
      data: {
        id: generateId(),
        project_id: 'demo',
        parent_id: null,
        type,
        title: `新${nodeTypes.find((n) => n.type === type)?.label}`,
        sort_order: 0,
        content: {},
        meta: {},
        version: 1,
        ai_status: 'none',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    };
    addNode(newNode);
    onClose();
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        padding: '20px',
        width: '280px',
      }}
    >
      <div
        style={{
          fontSize: '16px',
          fontWeight: '600',
          color: '#ffffff',
          marginBottom: '8px',
        }}
      >
        添加节点
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '12px',
        }}
      >
        {nodeTypes.map((node) => (
          <button
            key={node.type}
            onClick={() => handleAddNode(node.type)}
            style={{
              padding: '12px',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              color: '#ffffff',
              fontSize: '14px',
              cursor: 'pointer',
              transition: 'all 0.2s',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(59, 130, 246, 0.3)';
              e.currentTarget.style.borderColor = '#3b82f6';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            }}
          >
            <span style={{ fontSize: '24px' }}>{node.icon}</span>
            <span>{node.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/views/Editor/FloatingPanel/AddNodeSection.tsx
git commit -m "feat: create add node section component"
```

---

### Task 4: 创建 ResourcePoolSection 组件

**Files:**
- Create: `frontend/src/views/Editor/FloatingPanel/ResourcePoolSection.tsx`

- [ ] **Step 1: 创建 ResourcePoolSection 组件**

```typescript
import React, { useState } from 'react';
import { useCanvasStore } from '../../../store/canvasStore';

interface ResourcePoolSectionProps {
  onClose: () => void;
}

export const ResourcePoolSection: React.FC<ResourcePoolSectionProps> = ({ onClose }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const nodes = useCanvasStore((state) => state.nodes);

  const characters = nodes.filter((n) => n.data.type === 'character');
  const scenes = nodes.filter((n) => n.data.type === 'scene');

  const filteredCharacters = characters.filter(
    (n) => n.data.title.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const filteredScenes = scenes.filter(
    (n) => n.data.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        padding: '20px',
        width: '300px',
        maxHeight: '500px',
        overflowY: 'auto',
      }}
    >
      <div
        style={{
          fontSize: '16px',
          fontWeight: '600',
          color: '#ffffff',
          marginBottom: '8px',
        }}
      >
        资源池
      </div>

      <input
        type="text"
        placeholder="搜索资源..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{
          padding: '10px 12px',
          borderRadius: '8px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          color: '#ffffff',
          fontSize: '14px',
          outline: 'none',
        }}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <div
            style={{
              fontSize: '14px',
              fontWeight: '500',
              color: 'rgba(255, 255, 255, 0.8)',
              marginBottom: '8px',
            }}
          >
            人物 ({filteredCharacters.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {filteredCharacters.length > 0 ? (
              filteredCharacters.map((node) => (
                <div
                  key={node.id}
                  style={{
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(139, 92, 246, 0.2)',
                    border: '1px solid rgba(139, 92, 246, 0.3)',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(139, 92, 246, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(139, 92, 246, 0.2)';
                  }}
                >
                  <div style={{ color: '#ffffff', fontSize: '14px', fontWeight: '500' }}>
                    {node.data.title}
                  </div>
                  <div style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '12px' }}>
                    {node.data.content?.role || '角色'}
                  </div>
                </div>
              ))
            ) : (
              <div
                style={{
                  padding: '12px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  color: 'rgba(255, 255, 255, 0.5)',
                  fontSize: '13px',
                  textAlign: 'center',
                }}
              >
                暂无人物
              </div>
            )}
          </div>
        </div>

        <div>
          <div
            style={{
              fontSize: '14px',
              fontWeight: '500',
              color: 'rgba(255, 255, 255, 0.8)',
              marginBottom: '8px',
            }}
          >
            场景 ({filteredScenes.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {filteredScenes.length > 0 ? (
              filteredScenes.map((node) => (
                <div
                  key={node.id}
                  style={{
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(34, 197, 94, 0.2)',
                    border: '1px solid rgba(34, 197, 94, 0.3)',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.2)';
                  }}
                >
                  <div style={{ color: '#ffffff', fontSize: '14px', fontWeight: '500' }}>
                    {node.data.title}
                  </div>
                  <div style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '12px' }}>
                    {node.data.content?.type === 'interior' ? '内景' : '外景'}
                  </div>
                </div>
              ))
            ) : (
              <div
                style={{
                  padding: '12px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  color: 'rgba(255, 255, 255, 0.5)',
                  fontSize: '13px',
                  textAlign: 'center',
                }}
              >
                暂无场景
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/views/Editor/FloatingPanel/ResourcePoolSection.tsx
git commit -m "feat: create resource pool section component"
```

---

### Task 5: 创建 HelpSection 组件

**Files:**
- Create: `frontend/src/views/Editor/FloatingPanel/HelpSection.tsx`

- [ ] **Step 1: 创建 HelpSection 组件**

```typescript
import React from 'react';

interface HelpSectionProps {
  onClose: () => void;
}

const shortcuts = [
  { keys: ['Ctrl', 'Z'], action: '撤销' },
  { keys: ['Ctrl', 'Y'], action: '重做' },
  { keys: ['Ctrl', 'S'], action: '保存' },
  { keys: ['Ctrl', '+'], action: '放大' },
  { keys: ['Ctrl', '-'], action: '缩小' },
  { keys: ['Delete'], action: '删除选中节点' },
];

const guides = [
  {
    title: '创建节点',
    description: '点击左侧图标栏的"添加节点"按钮，选择要创建的节点类型',
  },
  {
    title: '连接节点',
    description: '从一个节点的输出端口拖拽到另一个节点的输入端口',
  },
  {
    title: '编辑节点',
    description: '点击节点选中，在节点下方的对话面板中进行编辑',
  },
  {
    title: '删除节点',
    description: '选中节点后按 Delete 键或使用上下文菜单',
  },
];

export const HelpSection: React.FC<HelpSectionProps> = ({ onClose }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        padding: '20px',
        width: '320px',
        maxHeight: '500px',
        overflowY: 'auto',
      }}
    >
      <div
        style={{
          fontSize: '16px',
          fontWeight: '600',
          color: '#ffffff',
          marginBottom: '8px',
        }}
      >
        操作说明
      </div>

      <div>
        <div
          style={{
            fontSize: '14px',
            fontWeight: '500',
            color: 'rgba(255, 255, 255, 0.8)',
            marginBottom: '12px',
          }}
        >
          快捷键
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {shortcuts.map((shortcut, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 12px',
                borderRadius: '6px',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
              }}
            >
              <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '13px' }}>
                {shortcut.action}
              </div>
              <div style={{ display: 'flex', gap: '4px' }}>
                {shortcut.keys.map((key, i) => (
                  <span
                    key={i}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '4px',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      color: '#ffffff',
                      fontSize: '12px',
                      fontFamily: 'monospace',
                    }}
                  >
                    {key}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div
          style={{
            fontSize: '14px',
            fontWeight: '500',
            color: 'rgba(255, 255, 255, 0.8)',
            marginBottom: '12px',
          }}
        >
          使用指南
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {guides.map((guide, index) => (
            <div
              key={index}
              style={{
                padding: '12px',
                borderRadius: '6px',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                borderLeft: '3px solid #3b82f6',
              }}
            >
              <div
                style={{
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: '500',
                  marginBottom: '4px',
                }}
              >
                {guide.title}
              </div>
              <div style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '13px' }}>
                {guide.description}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/views/Editor/FloatingPanel/HelpSection.tsx
git commit -m "feat: create help section component"
```

---

### Task 6: 创建 FloatingContent 组件

**Files:**
- Create: `frontend/src/views/Editor/FloatingPanel/FloatingContent.tsx`

- [ ] **Step 1: 创建 FloatingContent 组件**

```typescript
import React from 'react';
import { AddNodeSection } from './AddNodeSection';
import { ResourcePoolSection } from './ResourcePoolSection';
import { HelpSection } from './HelpSection';

type PanelType = 'addNode' | 'resources' | 'help' | null;

interface FloatingContentProps {
  activePanel: PanelType;
  onClose: () => void;
}

export const FloatingContent: React.FC<FloatingContentProps> = ({
  activePanel,
  onClose,
}) => {
  if (!activePanel) return null;

  const renderContent = () => {
    switch (activePanel) {
      case 'addNode':
        return <AddNodeSection onClose={onClose} />;
      case 'resources':
        return <ResourcePoolSection onClose={onClose} />;
      case 'help':
        return <HelpSection onClose={onClose} />;
      default:
        return null;
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'rgba(40, 40, 40, 0.95)',
        borderRadius: '12px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        overflow: 'hidden',
      }}
    >
      {renderContent()}
    </div>
  );
};
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/views/Editor/FloatingPanel/FloatingContent.tsx
git commit -m "feat: create floating content component"
```

---

### Task 7: 创建 FloatingPanel 主组件

**Files:**
- Create: `frontend/src/views/Editor/FloatingPanel/FloatingPanel.tsx`

- [ ] **Step 1: 创建 FloatingPanel 主组件**

```typescript
import React, { useState, useCallback } from 'react';
import { FloatingToolbar } from './FloatingToolbar';
import { FloatingContent } from './FloatingContent';

type PanelType = 'addNode' | 'resources' | 'help' | null;

export const FloatingPanel: React.FC = () => {
  const [activePanel, setActivePanel] = useState<PanelType>(null);

  const handlePanelChange = useCallback((panel: PanelType) => {
    setActivePanel(panel);
  }, []);

  const handleClose = useCallback(() => {
    setActivePanel(null);
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        left: '20px',
        top: '50%',
        transform: 'translateY(-50%)',
        zIndex: 1000,
        display: 'flex',
        gap: '12px',
        alignItems: 'flex-start',
      }}
    >
      <FloatingToolbar
        activePanel={activePanel}
        onPanelChange={handlePanelChange}
      />
      <FloatingContent activePanel={activePanel} onClose={handleClose} />
    </div>
  );
};
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/views/Editor/FloatingPanel/FloatingPanel.tsx
git commit -m "feat: create floating panel main component"
```

---

### Task 8: 更新 Editor 组件集成悬浮面板

**Files:**
- Modify: `frontend/src/views/Editor/Editor.tsx`

- [ ] **Step 1: 读取当前 Editor.tsx**

```bash
cat frontend/src/views/Editor/Editor.tsx
```

- [ ] **Step 2: 修改 Editor.tsx 添加悬浮面板**

```typescript
import React from 'react';
import CanvasContainer from './Canvas/CanvasContainer';
import Toolbar from './Toolbar/Toolbar';
import { FloatingPanel } from './FloatingPanel';

const Editor: React.FC = () => {
  return (
    <div className="h-screen flex flex-col bg-gray-900">
      <Toolbar />

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 relative">
          <CanvasContainer />
        </div>
      </div>

      <FloatingPanel />
    </div>
  );
};

export default Editor;
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/views/Editor/Editor.tsx
git commit -m "feat: integrate floating panel into editor"
```

---

### Task 9: 测试并验证功能

**Files:**
- Run: `npm run dev`

- [ ] **Step 1: 启动开发服务器**

```bash
cd frontend
npm run dev
```

- [ ] **Step 2: 验证功能**

1. 打开 http://localhost:5176
2. 点击左侧悬浮图标栏的三个图标
3. 验证各功能区域正常显示
4. 验证添加节点功能正常工作
5. 验证资源池显示正确数据
6. 验证操作说明显示正确

- [ ] **Step 3: Commit final changes**

```bash
git add .
git commit -m "feat: complete floating panel implementation"
```

---

## 自审检查

1. **Spec 覆盖:** 所有功能（添加节点、资源池、操作说明）都有对应的任务实现
2. **占位符检查:** 无 TBD/TODO，所有代码完整
3. **类型一致性:** 使用了统一的类型定义和组件结构

---

## 执行方式

**Plan complete and saved to `docs/superpowers/plans/2026-04-30-floating-panel.md`. Two execution options:**

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**