# Canvas Component Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a complete React Flow-based infinite canvas with 7 node types for the AI Screenwriter Workbench.

**Architecture:** Layered progressive implementation - first build the canvas infrastructure, then add node types, then interactions, finally connect to backend API. Uses Zustand for state management and React Flow for canvas rendering.

**Tech Stack:** React 19, React Flow (@xyflow/react), Zustand 5, TypeScript, Tailwind CSS, Axios

---

## File Structure

```
frontend/src/
├── lib/
│   └── utils.ts                    # 工具函数（cn 等）
├── types/
│   ├── canvas.ts                   # 画布类型定义
│   └── node.ts                     # 节点类型定义
├── store/
│   ├── canvasStore.ts              # 画布状态管理
│   └── historyStore.ts             # Undo/Redo 状态栈
├── hooks/
│   └── useCanvas.ts                # 画布操作 Hook
├── services/
│   ├── apiClient.ts                # Axios 封装
│   ├── nodeService.ts              # 节点 API
│   ├── projectService.ts           # 项目 API
│   └── canvasAdapter.ts            # 数据适配器
├── views/Editor/Canvas/
│   ├── CanvasContainer.tsx         # 画布容器（主入口）
│   ├── CustomNode.tsx              # 节点渲染分发器
│   ├── CustomEdge.tsx              # 自定义连线
│   └── nodes/
│       ├── OutlineNode.tsx         # 大纲节点
│       ├── ActNode.tsx             # 分幕节点
│       ├── EpisodeNode.tsx         # 分集节点
│       ├── ScriptNode.tsx          # 剧本节点
│       ├── ShotNode.tsx            # 分镜节点
│       ├── CharacterNode.tsx       # 人物节点
│       └── SceneNode.tsx           # 场景节点
└── views/Editor/Editor.tsx         # 编辑器主页面（修改）
```

---

## Phase 1: Foundation Layer

### Task 1: Create Utility Functions

**Files:**
- Create: `frontend/src/lib/utils.ts`

- [ ] **Step 1: Create utils.ts with cn function**

```typescript
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateId(): string {
  return crypto.randomUUID()
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => fn(...args), delay)
  }
}
```

- [ ] **Step 2: Install tailwind-merge dependency**

Run: `cd /Users/fangyan/Desktop/AI-Screenwriter-Workbench/frontend && pnpm add tailwind-merge`
Expected: Package installed successfully

- [ ] **Step 3: Commit**

```bash
git add frontend/src/lib/utils.ts frontend/package.json
git commit -m "feat(frontend): add utility functions for canvas"
```

---

### Task 2: Create Type Definitions

**Files:**
- Create: `frontend/src/types/node.ts`
- Create: `frontend/src/types/canvas.ts`

- [ ] **Step 1: Create node.ts type definitions**

```typescript
export type NodeType = 'outline' | 'act' | 'episode' | 'script' | 'shot' | 'character' | 'scene'

export type AIStatus = 'none' | 'pending' | 'generating' | 'done' | 'failed'

export interface NodeContent {
  summary?: string
  content?: string
  [key: string]: unknown
}

export interface CharacterContent {
  name: string
  role: string
  age?: number
  appearance?: string
  personality?: string
}

export interface SceneContent {
  name: string
  type: 'interior' | 'exterior'
  description?: string
}

export interface ScriptContent {
  dialogue?: string
  action?: string
  scene_heading?: string
}

export interface ShotContent {
  shot_number: number
  description: string
  camera_angle?: string
  duration?: number
  prompt?: string
}

export interface Node {
  id: string
  project_id: string
  parent_id: string | null
  type: NodeType
  title: string
  sort_order: number
  content: NodeContent | CharacterContent | SceneContent | ScriptContent | ShotContent
  meta: Record<string, unknown>
  version: number
  ai_status: AIStatus
  created_at: string
  updated_at: string
}

export interface NodeTree extends Node {
  children: NodeTree[]
}
```

- [ ] **Step 2: Create canvas.ts type definitions**

```typescript
import type { Node, Edge } from '@xyflow/react'
import type { Node as AppNode } from './node'

export interface Viewport {
  x: number
  y: number
  zoom: number
}

export interface NodePosition {
  x: number
  y: number
}

export interface Connection {
  id: string
  source: string
  target: string
  label?: string
}

export interface CanvasState {
  viewport: Viewport
  node_positions: Record<string, NodePosition>
  connections: Connection[]
}

export type RFNode = Node<AppNode, NodeType>
export type RFEdge = Edge

export interface CanvasData {
  nodes: RFNode[]
  edges: RFEdge[]
  viewport: Viewport
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/types/node.ts frontend/src/types/canvas.ts
git commit -m "feat(frontend): add type definitions for nodes and canvas"
```

---

### Task 3: Create Canvas Store

**Files:**
- Create: `frontend/src/store/canvasStore.ts`

- [ ] **Step 1: Create canvasStore.ts**

```typescript
import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import type { RFNode, RFEdge, Viewport, CanvasState } from '../types/canvas'
import { adaptCanvasToReactFlow, adaptReactFlowToCanvas } from '../services/canvasAdapter'

interface CanvasStore {
  nodes: RFNode[]
  edges: RFEdge[]
  viewport: Viewport
  selectedNodeId: string | null
  isLoading: boolean
  isDirty: boolean
  
  setNodes: (nodes: RFNode[] | ((nodes: RFNode[]) => RFNode[])) => void
  setEdges: (edges: RFEdge[] | ((edges: RFEdge[]) => RFEdge[])) => void
  setViewport: (viewport: Viewport) => void
  setSelectedNodeId: (id: string | null) => void
  setIsLoading: (loading: boolean) => void
  setIsDirty: (dirty: boolean) => void
  
  addNode: (node: RFNode) => void
  updateNode: (id: string, data: Partial<RFNode['data']>) => void
  removeNode: (id: string) => void
  
  addEdge: (edge: RFEdge) => void
  removeEdge: (id: string) => void
  
  loadCanvasData: (state: CanvasState, nodeTree: unknown) => void
  getCanvasState: () => CanvasState
  
  reset: () => void
}

const initialState = {
  nodes: [],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
  selectedNodeId: null,
  isLoading: false,
  isDirty: false,
}

export const useCanvasStore = create<CanvasStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,
        
        setNodes: (nodes) => set((state) => ({
          nodes: typeof nodes === 'function' ? nodes(state.nodes) : nodes,
          isDirty: true,
        })),
        
        setEdges: (edges) => set((state) => ({
          edges: typeof edges === 'function' ? edges(state.edges) : edges,
          isDirty: true,
        })),
        
        setViewport: (viewport) => set({ viewport, isDirty: true }),
        
        setSelectedNodeId: (id) => set({ selectedNodeId: id }),
        
        setIsLoading: (isLoading) => set({ isLoading }),
        
        setIsDirty: (isDirty) => set({ isDirty }),
        
        addNode: (node) => set((state) => ({
          nodes: [...state.nodes, node],
          isDirty: true,
        })),
        
        updateNode: (id, data) => set((state) => ({
          nodes: state.nodes.map((node) =>
            node.id === id ? { ...node, data: { ...node.data, ...data } } : node
          ),
          isDirty: true,
        })),
        
        removeNode: (id) => set((state) => ({
          nodes: state.nodes.filter((node) => node.id !== id),
          edges: state.edges.filter(
            (edge) => edge.source !== id && edge.target !== id
          ),
          selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
          isDirty: true,
        })),
        
        addEdge: (edge) => set((state) => ({
          edges: [...state.edges, edge],
          isDirty: true,
        })),
        
        removeEdge: (id) => set((state) => ({
          edges: state.edges.filter((edge) => edge.id !== id),
          isDirty: true,
        })),
        
        loadCanvasData: (state, nodeTree) => {
          const { nodes, edges } = adaptCanvasToReactFlow(nodeTree, state)
          set({
            nodes,
            edges,
            viewport: state.viewport,
            isLoading: false,
            isDirty: false,
          })
        },
        
        getCanvasState: () => {
          const { nodes, edges, viewport } = get()
          return adaptReactFlowToCanvas(nodes, edges, viewport)
        },
        
        reset: () => set(initialState),
      }),
      {
        name: 'canvas-storage',
        partialize: (state) => ({
          nodes: state.nodes,
          edges: state.edges,
          viewport: state.viewport,
        }),
      }
    ),
    { name: 'CanvasStore' }
  )
)
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/store/canvasStore.ts
git commit -m "feat(frontend): add Zustand store for canvas state management"
```

---

### Task 4: Create Canvas Adapter

**Files:**
- Create: `frontend/src/services/canvasAdapter.ts`

- [ ] **Step 1: Create canvasAdapter.ts**

```typescript
import type { RFNode, RFEdge, Viewport, CanvasState, NodePosition, Connection } from '../types/canvas'
import type { NodeTree } from '../types/node'

export function adaptCanvasToReactFlow(
  nodeTree: NodeTree[],
  canvasState: CanvasState
): { nodes: RFNode[]; edges: RFEdge[] } {
  const nodes: RFNode[] = []
  const edges: RFEdge[] = []
  
  function traverseTree(tree: NodeTree[], parentId: string | null = null) {
    tree.forEach((node) => {
      const position = canvasState.node_positions[node.id] || { x: 0, y: 0 }
      
      nodes.push({
        id: node.id,
        type: node.type,
        position,
        data: node,
        parentId: parentId || undefined,
      })
      
      if (node.children && node.children.length > 0) {
        traverseTree(node.children, node.id)
      }
    })
  }
  
  traverseTree(nodeTree)
  
  canvasState.connections.forEach((conn: Connection) => {
    edges.push({
      id: conn.id,
      source: conn.source,
      target: conn.target,
      label: conn.label,
      type: 'custom',
    })
  })
  
  return { nodes, edges }
}

export function adaptReactFlowToCanvas(
  nodes: RFNode[],
  edges: RFEdge[],
  viewport: Viewport
): CanvasState {
  const node_positions: Record<string, NodePosition> = {}
  
  nodes.forEach((node) => {
    node_positions[node.id] = {
      x: node.position.x,
      y: node.position.y,
    }
  })
  
  const connections: Connection[] = edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label as string | undefined,
  }))
  
  return {
    viewport,
    node_positions,
    connections,
  }
}

export function calculateInitialPositions(
  nodeCount: number,
  startIndex: number = 0
): NodePosition[] {
  const positions: NodePosition[] = []
  const startX = 100
  const startY = 100
  const gapX = 300
  const gapY = 200
  const cols = 4
  
  for (let i = 0; i < nodeCount; i++) {
    const index = startIndex + i
    positions.push({
      x: startX + (index % cols) * gapX,
      y: startY + Math.floor(index / cols) * gapY,
    })
  }
  
  return positions
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/services/canvasAdapter.ts
git commit -m "feat(frontend): add canvas data adapter for React Flow"
```

---

### Task 5: Create Basic Canvas Container

**Files:**
- Modify: `frontend/src/views/Editor/Canvas/CanvasContainer.tsx`

- [ ] **Step 1: Update CanvasContainer.tsx with React Flow**

```typescript
import { useCallback } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useOnViewportChange,
  type NodeChange,
  type EdgeChange,
  type Connection as RFConnection,
  addEdge,
  BackgroundVariant,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useCanvasStore } from '../../../store/canvasStore'
import { debounce } from '../../../lib/utils'

const nodeTypes = {}

const edgeTypes = {}

const defaultViewport = { x: 0, y: 0, zoom: 1 }

const CanvasContainer = () => {
  const {
    nodes: storeNodes,
    edges: storeEdges,
    setNodes: setStoreNodes,
    setEdges: setStoreEdges,
    setViewport,
    isDirty,
  } = useCanvasStore()
  
  const [nodes, setNodes, onNodesChange] = useNodesState(storeNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(storeEdges)
  
  const debouncedSave = useCallback(
    debounce(() => {
      console.log('Auto-saving canvas state...')
    }, 500),
    []
  )
  
  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChange(changes)
      if (changes.some((c) => c.type === 'position' && !c.dragging)) {
        debouncedSave()
      }
    },
    [onNodesChange, debouncedSave]
  )
  
  const handleEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      onEdgesChange(changes)
      debouncedSave()
    },
    [onEdgesChange, debouncedSave]
  )
  
  const onConnect = useCallback(
    (params: RFConnection) => {
      setEdges(addEdge(params, edges))
      debouncedSave()
    },
    [setEdges, edges, debouncedSave]
  )
  
  useOnViewportChange({
    onEnd: (viewport) => {
      setViewport(viewport)
      debouncedSave()
    },
  })
  
  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultViewport={defaultViewport}
        minZoom={0.1}
        maxZoom={2}
        fitView
        snapToGrid
        snapGrid={[15, 15]}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
        <Controls />
        <MiniMap
          nodeStrokeWidth={3}
          zoomable
          pannable
          className="bg-gray-100"
        />
      </ReactFlow>
    </div>
  )
}

export default CanvasContainer
```

- [ ] **Step 2: Update Editor.tsx to use full height**

```typescript
import CanvasContainer from './Canvas/CanvasContainer'
import Sidebar from './Sidebar/Sidebar'
import Panel from './Panel/Panel'
import Toolbar from './Toolbar/Toolbar'

const Editor = () => {
  return (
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
  )
}

export default Editor
```

- [ ] **Step 3: Verify canvas renders**

Run: `cd /Users/fangyan/Desktop/AI-Screenwriter-Workbench/frontend && pnpm run type-check`
Expected: No TypeScript errors

- [ ] **Step 4: Commit**

```bash
git add frontend/src/views/Editor/Canvas/CanvasContainer.tsx frontend/src/views/Editor/Editor.tsx
git commit -m "feat(frontend): integrate React Flow canvas with controls and minimap"
```

---

## Phase 2: Node Layer

### Task 6: Create Node Components Directory

**Files:**
- Create: `frontend/src/views/Editor/Canvas/nodes/OutlineNode.tsx`
- Create: `frontend/src/views/Editor/Canvas/nodes/ActNode.tsx`
- Create: `frontend/src/views/Editor/Canvas/nodes/EpisodeNode.tsx`
- Create: `frontend/src/views/Editor/Canvas/nodes/ScriptNode.tsx`
- Create: `frontend/src/views/Editor/Canvas/nodes/ShotNode.tsx`
- Create: `frontend/src/views/Editor/Canvas/nodes/CharacterNode.tsx`
- Create: `frontend/src/views/Editor/Canvas/nodes/SceneNode.tsx`

- [ ] **Step 1: Create OutlineNode.tsx**

```typescript
import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '../../../../lib/utils'
import type { Node } from '../../../../types/node'

const OutlineNode = memo(({ data, selected }: NodeProps<Node>) => {
  return (
    <div
      className={cn(
        'px-4 py-3 rounded-lg shadow-md border-2 min-w-[200px] max-w-[300px]',
        'bg-slate-800 text-white',
        selected ? 'border-blue-500 ring-2 ring-blue-300' : 'border-slate-600'
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-slate-400" />
      
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-medium px-2 py-0.5 bg-slate-600 rounded">
          大纲
        </span>
      </div>
      
      <h3 className="font-semibold text-lg truncate">{data.title || '未命名大纲'}</h3>
      
      {data.content?.summary && (
        <p className="text-sm text-slate-300 mt-1 line-clamp-2">
          {data.content.summary}
        </p>
      )}
      
      <Handle type="source" position={Position.Bottom} className="!bg-slate-400" />
    </div>
  )
})

OutlineNode.displayName = 'OutlineNode'

export default OutlineNode
```

- [ ] **Step 2: Create ActNode.tsx**

```typescript
import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '../../../../lib/utils'
import type { Node } from '../../../../types/node'

interface ActContent {
  act_number?: number
  summary?: string
}

const ActNode = memo(({ data, selected }: NodeProps<Node>) => {
  const content = data.content as ActContent
  const actNumber = content?.act_number || 1
  
  return (
    <div
      className={cn(
        'px-4 py-3 rounded-lg shadow-md border-2 min-w-[180px] max-w-[250px]',
        'bg-indigo-600 text-white',
        selected ? 'border-blue-400 ring-2 ring-blue-300' : 'border-indigo-400'
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-indigo-300" />
      
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-bold px-2 py-0.5 bg-indigo-800 rounded">
          第{actNumber}幕
        </span>
      </div>
      
      <h3 className="font-semibold truncate">{data.title || '未命名分幕'}</h3>
      
      {content?.summary && (
        <p className="text-sm text-indigo-200 mt-1 line-clamp-2">
          {content.summary}
        </p>
      )}
      
      <Handle type="source" position={Position.Bottom} className="!bg-indigo-300" />
    </div>
  )
})

ActNode.displayName = 'ActNode'

export default ActNode
```

- [ ] **Step 3: Create EpisodeNode.tsx**

```typescript
import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '../../../../lib/utils'
import type { Node } from '../../../../types/node'

interface EpisodeContent {
  episode_number?: number
  summary?: string
}

const EpisodeNode = memo(({ data, selected }: NodeProps<Node>) => {
  const content = data.content as EpisodeContent
  const episodeNumber = content?.episode_number || 1
  
  return (
    <div
      className={cn(
        'px-4 py-3 rounded-lg shadow-md border-2 min-w-[160px] max-w-[220px]',
        'bg-purple-600 text-white',
        selected ? 'border-blue-400 ring-2 ring-blue-300' : 'border-purple-400'
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-purple-300" />
      
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-bold px-2 py-0.5 bg-purple-800 rounded">
          第{episodeNumber}集
        </span>
      </div>
      
      <h3 className="font-semibold truncate">{data.title || '未命名分集'}</h3>
      
      {content?.summary && (
        <p className="text-sm text-purple-200 mt-1 line-clamp-2">
          {content.summary}
        </p>
      )}
      
      <Handle type="source" position={Position.Bottom} className="!bg-purple-300" />
    </div>
  )
})

EpisodeNode.displayName = 'EpisodeNode'

export default EpisodeNode
```

- [ ] **Step 4: Create ScriptNode.tsx**

```typescript
import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '../../../../lib/utils'
import type { Node } from '../../../../types/node'

interface ScriptContent {
  scene_heading?: string
  dialogue?: string
  action?: string
}

const ScriptNode = memo(({ data, selected }: NodeProps<Node>) => {
  const content = data.content as ScriptContent
  
  return (
    <div
      className={cn(
        'px-4 py-3 rounded-lg shadow-md border-2 min-w-[180px] max-w-[260px]',
        'bg-amber-50 text-gray-800',
        selected ? 'border-blue-500 ring-2 ring-blue-300' : 'border-amber-300'
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-amber-400" />
      
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-medium px-2 py-0.5 bg-amber-200 text-amber-800 rounded">
          剧本
        </span>
      </div>
      
      {content?.scene_heading && (
        <p className="text-xs text-amber-600 font-mono mb-1">
          {content.scene_heading}
        </p>
      )}
      
      <h3 className="font-semibold truncate">{data.title || '未命名剧本'}</h3>
      
      {(content?.dialogue || content?.action) && (
        <p className="text-sm text-gray-600 mt-1 line-clamp-2">
          {content.dialogue || content.action}
        </p>
      )}
      
      <Handle type="source" position={Position.Bottom} className="!bg-amber-400" />
    </div>
  )
})

ScriptNode.displayName = 'ScriptNode'

export default ScriptNode
```

- [ ] **Step 5: Create ShotNode.tsx**

```typescript
import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '../../../../lib/utils'
import type { Node } from '../../../../types/node'

interface ShotContent {
  shot_number?: number
  description?: string
  camera_angle?: string
  duration?: number
}

const ShotNode = memo(({ data, selected }: NodeProps<Node>) => {
  const content = data.content as ShotContent
  const shotNumber = content?.shot_number || 1
  
  return (
    <div
      className={cn(
        'px-3 py-2 rounded-lg shadow-md border-2 min-w-[140px] max-w-[200px]',
        'bg-teal-50 text-gray-800',
        selected ? 'border-blue-500 ring-2 ring-blue-300' : 'border-teal-300'
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-teal-400" />
      
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-bold px-2 py-0.5 bg-teal-200 text-teal-800 rounded">
          镜头{shotNumber}
        </span>
        {content?.duration && (
          <span className="text-xs text-teal-600">{content.duration}s</span>
        )}
      </div>
      
      <h4 className="font-medium text-sm truncate">{data.title || '未命名镜头'}</h4>
      
      {content?.description && (
        <p className="text-xs text-gray-600 mt-1 line-clamp-2">
          {content.description}
        </p>
      )}
      
      {content?.camera_angle && (
        <p className="text-xs text-teal-600 mt-1 italic">
          {content.camera_angle}
        </p>
      )}
      
      <Handle type="source" position={Position.Bottom} className="!bg-teal-400" />
    </div>
  )
})

ShotNode.displayName = 'ShotNode'

export default ShotNode
```

- [ ] **Step 6: Create CharacterNode.tsx**

```typescript
import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '../../../../lib/utils'
import type { Node } from '../../../../types/node'

interface CharacterContent {
  name?: string
  role?: string
  age?: number
}

const CharacterNode = memo(({ data, selected }: NodeProps<Node>) => {
  const content = data.content as CharacterContent
  const name = content?.name || data.title || '未命名人物'
  
  const roleColors: Record<string, string> = {
    主角: 'border-rose-400 bg-rose-50',
    配角: 'border-blue-400 bg-blue-50',
    反派: 'border-gray-600 bg-gray-100',
    龙套: 'border-gray-300 bg-gray-50',
  }
  
  const roleColor = roleColors[content?.role || ''] || 'border-violet-400 bg-violet-50'
  
  return (
    <div
      className={cn(
        'px-3 py-2 rounded-lg shadow-md border-2 min-w-[120px] max-w-[180px]',
        roleColor,
        selected ? 'ring-2 ring-blue-300' : ''
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-violet-400" />
      
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center text-white font-bold text-sm">
          {name.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-sm truncate">{name}</h4>
          {content?.role && (
            <span className="text-xs text-gray-500">{content.role}</span>
          )}
        </div>
      </div>
      
      {content?.age && (
        <p className="text-xs text-gray-500 mt-1">{content.age}岁</p>
      )}
      
      <Handle type="source" position={Position.Bottom} className="!bg-violet-400" />
    </div>
  )
})

CharacterNode.displayName = 'CharacterNode'

export default CharacterNode
```

- [ ] **Step 7: Create SceneNode.tsx**

```typescript
import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '../../../../lib/utils'
import type { Node } from '../../../../types/node'

interface SceneContent {
  name?: string
  type?: 'interior' | 'exterior'
  description?: string
}

const SceneNode = memo(({ data, selected }: NodeProps<Node>) => {
  const content = data.content as SceneContent
  const sceneName = content?.name || data.title || '未命名场景'
  
  const typeConfig = {
    interior: { label: '内景', icon: '🏠', color: 'border-green-400 bg-green-50' },
    exterior: { label: '外景', icon: '🌳', color: 'border-sky-400 bg-sky-50' },
  }
  
  const config = typeConfig[content?.type || 'interior']
  
  return (
    <div
      className={cn(
        'px-3 py-2 rounded-lg shadow-md border-2 min-w-[140px] max-w-[200px]',
        config.color,
        selected ? 'ring-2 ring-blue-300' : ''
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-green-400" />
      
      <div className="flex items-center gap-2 mb-1">
        <span className="text-lg">{config.icon}</span>
        <span className="text-xs font-medium px-2 py-0.5 bg-white/50 rounded">
          {config.label}
        </span>
      </div>
      
      <h4 className="font-semibold text-sm truncate">{sceneName}</h4>
      
      {content?.description && (
        <p className="text-xs text-gray-600 mt-1 line-clamp-2">
          {content.description}
        </p>
      )}
      
      <Handle type="source" position={Position.Bottom} className="!bg-green-400" />
    </div>
  )
})

SceneNode.displayName = 'SceneNode'

export default SceneNode
```

- [ ] **Step 8: Commit all node components**

```bash
git add frontend/src/views/Editor/Canvas/nodes/
git commit -m "feat(frontend): add all 7 node type components for canvas"
```

---

### Task 7: Create Custom Node Dispatcher

**Files:**
- Create: `frontend/src/views/Editor/Canvas/CustomNode.tsx`

- [ ] **Step 1: Create CustomNode.tsx**

```typescript
import { memo } from 'react'
import type { NodeProps } from '@xyflow/react'
import type { Node } from '../../../types/node'
import OutlineNode from './nodes/OutlineNode'
import ActNode from './nodes/ActNode'
import EpisodeNode from './nodes/EpisodeNode'
import ScriptNode from './nodes/ScriptNode'
import ShotNode from './nodes/ShotNode'
import CharacterNode from './nodes/CharacterNode'
import SceneNode from './nodes/SceneNode'

const nodeComponents = {
  outline: OutlineNode,
  act: ActNode,
  episode: EpisodeNode,
  script: ScriptNode,
  shot: ShotNode,
  character: CharacterNode,
  scene: SceneNode,
} as const

const CustomNode = memo((props: NodeProps<Node>) => {
  const NodeComponent = nodeComponents[props.type as keyof typeof nodeComponents]
  
  if (!NodeComponent) {
    console.warn(`Unknown node type: ${props.type}`)
    return (
      <div className="px-4 py-2 bg-gray-200 rounded border border-gray-400">
        <p className="text-sm text-gray-600">Unknown node type</p>
      </div>
    )
  }
  
  return <NodeComponent {...props} />
})

CustomNode.displayName = 'CustomNode'

export default CustomNode
```

- [ ] **Step 2: Update CanvasContainer to use CustomNode**

```typescript
import { useCallback } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useOnViewportChange,
  type NodeChange,
  type EdgeChange,
  type Connection as RFConnection,
  addEdge,
  BackgroundVariant,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useCanvasStore } from '../../../store/canvasStore'
import { debounce } from '../../../lib/utils'
import CustomNode from './CustomNode'

const nodeTypes = {
  outline: CustomNode,
  act: CustomNode,
  episode: CustomNode,
  script: CustomNode,
  shot: CustomNode,
  character: CustomNode,
  scene: CustomNode,
}

const edgeTypes = {}

const defaultViewport = { x: 0, y: 0, zoom: 1 }

const CanvasContainer = () => {
  const {
    nodes: storeNodes,
    edges: storeEdges,
    setViewport,
  } = useCanvasStore()
  
  const [nodes, setNodes, onNodesChange] = useNodesState(storeNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(storeEdges)
  
  const debouncedSave = useCallback(
    debounce(() => {
      console.log('Auto-saving canvas state...')
    }, 500),
    []
  )
  
  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChange(changes)
      if (changes.some((c) => c.type === 'position' && !c.dragging)) {
        debouncedSave()
      }
    },
    [onNodesChange, debouncedSave]
  )
  
  const handleEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      onEdgesChange(changes)
      debouncedSave()
    },
    [onEdgesChange, debouncedSave]
  )
  
  const onConnect = useCallback(
    (params: RFConnection) => {
      setEdges(addEdge(params, edges))
      debouncedSave()
    },
    [setEdges, edges, debouncedSave]
  )
  
  useOnViewportChange({
    onEnd: (viewport) => {
      setViewport(viewport)
      debouncedSave()
    },
  })
  
  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultViewport={defaultViewport}
        minZoom={0.1}
        maxZoom={2}
        fitView
        snapToGrid
        snapGrid={[15, 15]}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
        <Controls />
        <MiniMap
          nodeStrokeWidth={3}
          zoomable
          pannable
          className="bg-gray-100"
        />
      </ReactFlow>
    </div>
  )
}

export default CanvasContainer
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/views/Editor/Canvas/CustomNode.tsx frontend/src/views/Editor/Canvas/CanvasContainer.tsx
git commit -m "feat(frontend): add custom node dispatcher and integrate with canvas"
```

---

### Task 8: Add Demo Data for Testing

**Files:**
- Modify: `frontend/src/store/canvasStore.ts`

- [ ] **Step 1: Add demo nodes to canvasStore**

Add this after the `initialState` definition in canvasStore.ts:

```typescript
const demoNodes: RFNode[] = [
  {
    id: '1',
    type: 'outline',
    position: { x: 400, y: 50 },
    data: {
      id: '1',
      project_id: 'demo',
      parent_id: null,
      type: 'outline',
      title: '《都市传说》',
      sort_order: 0,
      content: { summary: '一个关于都市传说的悬疑故事，讲述主人公发现身边隐藏的秘密...' },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  {
    id: '2',
    type: 'act',
    position: { x: 200, y: 200 },
    data: {
      id: '2',
      project_id: 'demo',
      parent_id: '1',
      type: 'act',
      title: '第一幕：发现',
      sort_order: 0,
      content: { act_number: 1, summary: '主人公发现神秘线索' },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  {
    id: '3',
    type: 'act',
    position: { x: 500, y: 200 },
    data: {
      id: '3',
      project_id: 'demo',
      parent_id: '1',
      type: 'act',
      title: '第二幕：调查',
      sort_order: 1,
      content: { act_number: 2, summary: '深入调查真相' },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  {
    id: '4',
    type: 'episode',
    position: { x: 100, y: 380 },
    data: {
      id: '4',
      project_id: 'demo',
      parent_id: '2',
      type: 'episode',
      title: '第1集：神秘电话',
      sort_order: 0,
      content: { episode_number: 1, summary: '深夜接到神秘电话' },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  {
    id: '5',
    type: 'character',
    position: { x: 750, y: 100 },
    data: {
      id: '5',
      project_id: 'demo',
      parent_id: null,
      type: 'character',
      title: '林晓',
      sort_order: 0,
      content: { name: '林晓', role: '主角', age: 28 },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  {
    id: '6',
    type: 'scene',
    position: { x: 750, y: 250 },
    data: {
      id: '6',
      project_id: 'demo',
      parent_id: null,
      type: 'scene',
      title: '林晓公寓',
      sort_order: 0,
      content: { name: '林晓公寓', type: 'interior', description: '现代简约风格的一居室' },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
]

const demoEdges: RFEdge[] = [
  { id: 'e1-2', source: '1', target: '2', type: 'custom' },
  { id: 'e1-3', source: '1', target: '3', type: 'custom' },
  { id: 'e2-4', source: '2', target: '4', type: 'custom' },
]
```

Then update the `initialState` to use demo data:

```typescript
const initialState = {
  nodes: demoNodes,
  edges: demoEdges,
  viewport: { x: 0, y: 0, zoom: 1 },
  selectedNodeId: null,
  isLoading: false,
  isDirty: false,
}
```

- [ ] **Step 2: Verify demo data renders**

Run: `cd /Users/fangyan/Desktop/AI-Screenwriter-Workbench/frontend && pnpm run type-check`
Expected: No TypeScript errors

- [ ] **Step 3: Commit**

```bash
git add frontend/src/store/canvasStore.ts
git commit -m "feat(frontend): add demo nodes for canvas testing"
```

---

## Phase 3: Interaction Layer

### Task 9: Create Custom Edge Component

**Files:**
- Create: `frontend/src/views/Editor/Canvas/CustomEdge.tsx`

- [ ] **Step 1: Create CustomEdge.tsx**

```typescript
import { memo } from 'react'
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from '@xyflow/react'
import { cn } from '../../../lib/utils'

const CustomEdge = memo(({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  label,
  selected,
}: EdgeProps) => {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  })
  
  return (
    <>
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          strokeWidth: selected ? 3 : 2,
          stroke: selected ? '#3b82f6' : '#94a3b8',
        }}
      />
      {label && (
        <EdgeLabelRenderer>
          <div
            className={cn(
              'absolute px-2 py-1 text-xs font-medium rounded',
              'bg-white border border-gray-300 shadow-sm',
              'pointer-events-auto cursor-pointer',
              selected && 'border-blue-500 bg-blue-50'
            )}
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
})

CustomEdge.displayName = 'CustomEdge'

export default CustomEdge
```

- [ ] **Step 2: Update CanvasContainer to use CustomEdge**

```typescript
import CustomEdge from './CustomEdge'

const edgeTypes = {
  custom: CustomEdge,
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/views/Editor/Canvas/CustomEdge.tsx frontend/src/views/Editor/Canvas/CanvasContainer.tsx
git commit -m "feat(frontend): add custom edge component with label support"
```

---

### Task 10: Create useCanvas Hook

**Files:**
- Create: `frontend/src/hooks/useCanvas.ts`

- [ ] **Step 1: Create useCanvas.ts**

```typescript
import { useCallback, useEffect } from 'react'
import { useReactFlow, useOnSelectionChange } from '@xyflow/react'
import { useCanvasStore } from '../store/canvasStore'
import { generateId, debounce } from '../lib/utils'
import type { RFNode, RFEdge } from '../types/canvas'
import type { Node, NodeType } from '../types/node'

export function useCanvas() {
  const reactFlowInstance = useReactFlow()
  const {
    nodes,
    edges,
    selectedNodeId,
    setNodes,
    setEdges,
    setSelectedNodeId,
    addNode,
    removeNode,
    addEdge,
    removeEdge,
    getCanvasState,
  } = useCanvasStore()
  
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedNodeId) {
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
          return
        }
        removeNode(selectedNodeId)
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedNodeId, removeNode])
  
  useOnSelectionChange({
    onChange: ({ nodes: selectedNodes }) => {
      const selected = selectedNodes[0]
      setSelectedNodeId(selected?.id || null)
    },
  })
  
  const createNode = useCallback(
    (type: NodeType, position?: { x: number; y: number }) => {
      const id = generateId()
      const viewport = reactFlowInstance.getViewport()
      const defaultPosition = position || {
        x: -viewport.x / viewport.zoom + 200,
        y: -viewport.y / viewport.zoom + 200,
      }
      
      const newNode: RFNode = {
        id,
        type,
        position: defaultPosition,
        data: {
          id,
          project_id: 'demo',
          parent_id: null,
          type,
          title: getDefaultTitle(type),
          sort_order: nodes.length,
          content: {},
          meta: {},
          version: 1,
          ai_status: 'none',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        } as Node,
      }
      
      addNode(newNode)
      return newNode
    },
    [addNode, nodes.length, reactFlowInstance]
  )
  
  const connectNodes = useCallback(
    (sourceId: string, targetId: string, label?: string) => {
      const id = `e${sourceId}-${targetId}`
      const newEdge: RFEdge = {
        id,
        source: sourceId,
        target: targetId,
        type: 'custom',
        label,
      }
      addEdge(newEdge)
      return newEdge
    },
    [addEdge]
  )
  
  const deleteSelectedNode = useCallback(() => {
    if (selectedNodeId) {
      removeNode(selectedNodeId)
    }
  }, [selectedNodeId, removeNode])
  
  const fitView = useCallback(() => {
    reactFlowInstance.fitView({ padding: 0.2 })
  }, [reactFlowInstance])
  
  const zoomIn = useCallback(() => {
    reactFlowInstance.zoomIn()
  }, [reactFlowInstance])
  
  const zoomOut = useCallback(() => {
    reactFlowInstance.zoomOut()
  }, [reactFlowInstance])
  
  const resetView = useCallback(() => {
    reactFlowInstance.setViewport({ x: 0, y: 0, zoom: 1 })
  }, [reactFlowInstance])
  
  return {
    nodes,
    edges,
    selectedNodeId,
    createNode,
    connectNodes,
    deleteSelectedNode,
    fitView,
    zoomIn,
    zoomOut,
    resetView,
    getCanvasState,
  }
}

function getDefaultTitle(type: NodeType): string {
  const titles: Record<NodeType, string> = {
    outline: '新大纲',
    act: '新分幕',
    episode: '新分集',
    script: '新剧本',
    shot: '新镜头',
    character: '新人物',
    scene: '新场景',
  }
  return titles[type]
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/hooks/useCanvas.ts
git commit -m "feat(frontend): add useCanvas hook for canvas operations"
```

---

### Task 11: Update Toolbar with Canvas Actions

**Files:**
- Modify: `frontend/src/views/Editor/Toolbar/Toolbar.tsx`

- [ ] **Step 1: Update Toolbar.tsx**

```typescript
import { useState } from 'react'
import { useCanvas } from '../../../hooks/useCanvas'
import type { NodeType } from '../../../types/node'

const nodeTypeOptions: { type: NodeType; label: string; icon: string }[] = [
  { type: 'outline', label: '大纲', icon: '📄' },
  { type: 'act', label: '分幕', icon: '🎭' },
  { type: 'episode', label: '分集', icon: '📺' },
  { type: 'script', label: '剧本', icon: '📝' },
  { type: 'shot', label: '分镜', icon: '🎬' },
  { type: 'character', label: '人物', icon: '👤' },
  { type: 'scene', label: '场景', icon: '🏠' },
]

const Toolbar = () => {
  const { createNode, deleteSelectedNode, fitView, zoomIn, zoomOut, resetView, selectedNodeId } = useCanvas()
  const [showNodeMenu, setShowNodeMenu] = useState(false)
  
  const handleAddNode = (type: NodeType) => {
    createNode(type)
    setShowNodeMenu(false)
  }
  
  return (
    <div className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-4 shadow-sm">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-semibold text-gray-800">AI 编剧工作台</h1>
        
        <div className="h-6 w-px bg-gray-300" />
        
        <div className="relative">
          <button
            onClick={() => setShowNodeMenu(!showNodeMenu)}
            className="px-3 py-1.5 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors text-sm font-medium"
          >
            + 添加节点
          </button>
          
          {showNodeMenu && (
            <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-1 min-w-[120px]">
              {nodeTypeOptions.map((option) => (
                <button
                  key={option.type}
                  onClick={() => handleAddNode(option.type)}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center gap-2"
                >
                  <span>{option.icon}</span>
                  <span>{option.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        
        {selectedNodeId && (
          <button
            onClick={deleteSelectedNode}
            className="px-3 py-1.5 bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors text-sm font-medium"
          >
            删除节点
          </button>
        )}
      </div>
      
      <div className="flex items-center gap-2">
        <button
          onClick={zoomOut}
          className="p-2 hover:bg-gray-100 rounded-md transition-colors"
          title="缩小"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
          </svg>
        </button>
        
        <button
          onClick={zoomIn}
          className="p-2 hover:bg-gray-100 rounded-md transition-colors"
          title="放大"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
        
        <button
          onClick={fitView}
          className="p-2 hover:bg-gray-100 rounded-md transition-colors"
          title="适应画布"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
        </button>
        
        <button
          onClick={resetView}
          className="p-2 hover:bg-gray-100 rounded-md transition-colors"
          title="重置视图"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>
    </div>
  )
}

export default Toolbar
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/views/Editor/Toolbar/Toolbar.tsx
git commit -m "feat(frontend): update toolbar with node creation and view controls"
```

---

## Phase 4: Data Layer

### Task 12: Create API Client

**Files:**
- Create: `frontend/src/services/apiClient.ts`

- [ ] **Step 1: Create apiClient.ts**

```typescript
import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'

const API_BASE_URL = '/api/v1'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('access_token')
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error: AxiosError) => {
    return Promise.reject(error)
  }
)

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      
      try {
        const refreshToken = localStorage.getItem('refresh_token')
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refresh_token: refreshToken,
          })
          
          const { access_token } = response.data.data
          localStorage.setItem('access_token', access_token)
          
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${access_token}`
          }
          
          return apiClient(originalRequest)
        }
      } catch (refreshError) {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        window.location.href = '/login'
        return Promise.reject(refreshError)
      }
    }
    
    return Promise.reject(error)
  }
)

export default apiClient
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/services/apiClient.ts
git commit -m "feat(frontend): add API client with auth interceptors"
```

---

### Task 13: Create Node Service

**Files:**
- Create: `frontend/src/services/nodeService.ts`

- [ ] **Step 1: Create nodeService.ts**

```typescript
import apiClient from './apiClient'
import type { Node, NodeTree } from '../types/node'

interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

interface CreateNodeParams {
  project_id: string
  parent_id: string | null
  type: Node['type']
  title: string
  content?: Record<string, unknown>
}

interface UpdateNodeParams {
  title?: string
  content?: Record<string, unknown>
  version: number
}

export const nodeService = {
  async getTree(projectId: string): Promise<NodeTree[]> {
    const response = await apiClient.get<ApiResponse<NodeTree[]>>(`/projects/${projectId}/nodes/tree`)
    return response.data.data
  },
  
  async getById(nodeId: string): Promise<Node> {
    const response = await apiClient.get<ApiResponse<Node>>(`/nodes/${nodeId}`)
    return response.data.data
  },
  
  async create(projectId: string, params: CreateNodeParams): Promise<Node> {
    const response = await apiClient.post<ApiResponse<Node>>(`/projects/${projectId}/nodes`, params)
    return response.data.data
  },
  
  async update(nodeId: string, params: UpdateNodeParams): Promise<Node> {
    const response = await apiClient.put<ApiResponse<Node>>(`/nodes/${nodeId}`, params)
    return response.data.data
  },
  
  async delete(nodeId: string): Promise<void> {
    await apiClient.delete(`/nodes/${nodeId}`)
  },
  
  async move(nodeId: string, newParentId: string | null, newSortOrder: number): Promise<Node> {
    const response = await apiClient.patch<ApiResponse<Node>>(`/nodes/${nodeId}/move`, {
      new_parent_id: newParentId,
      new_sort_order: newSortOrder,
    })
    return response.data.data
  },
  
  async getResources(nodeId: string): Promise<Node[]> {
    const response = await apiClient.get<ApiResponse<Node[]>>(`/nodes/${nodeId}/resources`)
    return response.data.data
  },
  
  async addResource(nodeId: string, resourceId: string): Promise<void> {
    await apiClient.post(`/nodes/${nodeId}/resources`, { resource_id: resourceId })
  },
  
  async removeResource(nodeId: string, resourceId: string): Promise<void> {
    await apiClient.delete(`/nodes/${nodeId}/resources/${resourceId}`)
  },
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/services/nodeService.ts
git commit -m "feat(frontend): add node service for CRUD operations"
```

---

### Task 14: Create Project Service

**Files:**
- Create: `frontend/src/services/projectService.ts`

- [ ] **Step 1: Create projectService.ts**

```typescript
import apiClient from './apiClient'
import type { CanvasState } from '../types/canvas'
import type { NodeTree } from '../types/node'

interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

interface Project {
  id: string
  name: string
  description?: string
  created_at: string
  updated_at: string
}

interface DashboardData {
  project: Project
  node_tree: NodeTree[]
  canvas_state: CanvasState
}

interface CreateProjectParams {
  name: string
  description?: string
}

interface UpdateCanvasParams {
  canvas_state: CanvasState
  version: number
}

export const projectService = {
  async getList(): Promise<Project[]> {
    const response = await apiClient.get<ApiResponse<Project[]>>('/projects')
    return response.data.data
  },
  
  async getById(projectId: string): Promise<Project> {
    const response = await apiClient.get<ApiResponse<Project>>(`/projects/${projectId}`)
    return response.data.data
  },
  
  async create(params: CreateProjectParams): Promise<Project> {
    const response = await apiClient.post<ApiResponse<Project>>('/projects', params)
    return response.data.data
  },
  
  async update(projectId: string, params: Partial<CreateProjectParams>): Promise<Project> {
    const response = await apiClient.put<ApiResponse<Project>>(`/projects/${projectId}`, params)
    return response.data.data
  },
  
  async delete(projectId: string): Promise<void> {
    await apiClient.delete(`/projects/${projectId}`)
  },
  
  async getDashboard(projectId: string): Promise<DashboardData> {
    const response = await apiClient.get<ApiResponse<DashboardData>>(`/projects/${projectId}/dashboard`)
    return response.data.data
  },
  
  async saveCanvas(projectId: string, params: UpdateCanvasParams): Promise<void> {
    await apiClient.put(`/projects/${projectId}/canvas`, params)
  },
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/services/projectService.ts
git commit -m "feat(frontend): add project service for project and canvas operations"
```

---

### Task 15: Final Integration and Testing

**Files:**
- Modify: `frontend/src/views/Editor/Canvas/CanvasContainer.tsx`

- [ ] **Step 1: Run type check**

Run: `cd /Users/fangyan/Desktop/AI-Screenwriter-Workbench/frontend && pnpm run type-check`
Expected: No TypeScript errors

- [ ] **Step 2: Run lint check**

Run: `cd /Users/fangyan/Desktop/AI-Screenwriter-Workbench/frontend && pnpm run lint`
Expected: No lint errors (or fix any issues)

- [ ] **Step 3: Test in browser**

1. Open http://localhost:5174
2. Verify canvas renders with demo nodes
3. Test zoom in/out buttons
4. Test fit view button
5. Test adding new nodes from toolbar
6. Test deleting nodes (select + Delete key or button)
7. Test dragging nodes
8. Test connecting nodes by dragging from handle

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "feat(frontend): complete canvas component implementation"
```

---

## Summary

This plan implements a complete React Flow-based canvas component with:

1. **Foundation Layer**: Utility functions, type definitions, Zustand store, canvas adapter
2. **Node Layer**: 7 custom node types (outline, act, episode, script, shot, character, scene)
3. **Interaction Layer**: Custom edges, useCanvas hook, toolbar integration
4. **Data Layer**: API client, node service, project service

Each task is self-contained and can be implemented independently. The demo data allows immediate visual testing without backend connection.
