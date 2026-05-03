# 连接点动态吸附功能实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现连接点动态吸附交互：鼠标靠近连接点时出现，吸附后跟随鼠标，拖拽释放可创建连线

**Architecture:** 使用全局 Hook 监听鼠标移动，通过状态提升管理吸附逻辑，增强 MagneticHandle 组件支持位置跟随和拖拽事件

**Tech Stack:** React Hooks, @xyflow/react, TypeScript

---

## 文件结构

```
Canvas/
├── hooks/
│   └── useMagnetSnap.ts          # 新建：吸附逻辑 Hook
├── MagneticHandle.tsx             # 修改：增强吸附跟随
├── CanvasContainer.tsx            # 修改：集成 Hook
└── nodes/
    ├── TextNode.tsx               # 修改：传递吸附状态
    ├── ImageNode.tsx              # 修改：传递吸附状态
    ├── VideoNode.tsx             # 修改：传递吸附状态
    ├── VideoCompositeNode.tsx    # 修改：传递吸附状态
    ├── AudioNode.tsx             # 修改：传递吸附状态
    └── ScriptNode.tsx            # 修改：传递吸附状态
```

---

## Task 1: 创建 useMagnetSnap Hook

**Files:**
- Create: `frontend/src/views/Editor/Canvas/hooks/useMagnetSnap.ts`
- Modify: `frontend/src/views/Editor/Canvas/CanvasContainer.tsx` (集成 Hook)

- [ ] **Step 1: 创建 hooks 目录**

```bash
mkdir -p frontend/src/views/Editor/Canvas/hooks
```

- [ ] **Step 2: 编写 useMagnetSnap.ts Hook**

```typescript
// frontend/src/views/Editor/Canvas/hooks/useMagnetSnap.ts
import { useState, useCallback, useRef, useEffect } from 'react';
import { useReactFlow, useStore } from '@xyflow/react';

const APPEAR_THRESHOLD = 40;    // 连接点出现阈值（px）
const SNAP_THRESHOLD = 20;      // 吸附阈值（px）
const DISAPPEAR_THRESHOLD = 50; // 消失阈值（px）

export interface HandleInfo {
  nodeId: string;
  handleId: string;
  type: 'source' | 'target';
  position: 'left' | 'right';
  screenX: number;  // 屏幕坐标 X
  screenY: number;  // 屏幕坐标 Y
}

export interface MagnetSnapState {
  activeHandle: HandleInfo | null;    // 当前激活的连接点（显示状态）
  snappedHandle: HandleInfo | null;    // 被吸附的连接点（跟随鼠标）
  isDragging: boolean;                // 是否正在拖拽创建连线
  mousePosition: { x: number; y: number }; // 当前鼠标位置
}

export const useMagnetSnap = () => {
  const { getNodes } = useReactFlow();
  const viewport = useStore((state) => state.transform);
  
  const [activeHandle, setActiveHandle] = useState<HandleInfo | null>(null);
  const [snappedHandle, setSnappedHandle] = useState<HandleInfo | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  
  const mousePosRef = useRef({ x: 0, y: 0 });
  const originalHandlePosRef = useRef<HandleInfo | null>(null);
  
  /**
   * 获取画布容器的边界
   */
  const getCanvasBounds = useCallback(() => {
    const canvas = document.querySelector('.react-flow');
    if (!canvas) return null;
    return canvas.getBoundingClientRect();
  }, []);
  
  /**
   * 获取所有连接点的屏幕坐标
   */
  const getAllHandles = useCallback((): HandleInfo[] => {
    const bounds = getCanvasBounds();
    if (!bounds) return [];
    
    const nodes = getNodes();
    const handles: HandleInfo[] = [];
    
    nodes.forEach(node => {
      const nodeElement = document.querySelector(`[data-node-id="${node.id}"]`);
      if (!nodeElement) return;
      
      const nodeRect = nodeElement.getBoundingClientRect();
      
      // 左右两个连接点
      const positions: Array<{ pos: 'left' | 'right'; screenX: number; screenY: number }> = [
        { pos: 'left', screenX: nodeRect.left - 24, screenY: nodeRect.top + nodeRect.height / 2 },
        { pos: 'right', screenX: nodeRect.right + 24, screenY: nodeRect.top + nodeRect.height / 2 },
      ];
      
      positions.forEach(({ pos, screenX, screenY }) => {
        handles.push({
          nodeId: node.id,
          handleId: `${node.id}-${pos}`,
          type: pos === 'left' ? 'target' : 'source',
          position: pos,
          screenX,
          screenY,
        });
      });
    });
    
    return handles;
  }, [getNodes, getCanvasBounds]);
  
  /**
   * 计算鼠标到连接点的距离
   */
  const getDistanceToHandle = useCallback((mouseX: number, mouseY: number, handle: HandleInfo): number => {
    const dx = mouseX - handle.screenX;
    const dy = mouseY - handle.screenY;
    return Math.sqrt(dx * dx + dy * dy);
  }, []);
  
  /**
   * 查找最近的连接点
   */
  const findClosestHandle = useCallback((mouseX: number, mouseY: number, threshold: number): HandleInfo | null => {
    const handles = getAllHandles();
    let minDistance = threshold;
    let closest: HandleInfo | null = null;
    
    handles.forEach(handle => {
      const distance = getDistanceToHandle(mouseX, mouseY, handle);
      if (distance < minDistance) {
        minDistance = distance;
        closest = handle;
      }
    });
    
    return closest;
  }, [getAllHandles, getDistanceToHandle]);
  
  /**
   * 鼠标移动处理
   */
  const handleMouseMove = useCallback((e: MouseEvent) => {
    const mouseX = e.clientX;
    const mouseY = e.clientY;
    mousePosRef.current = { x: mouseX, y: mouseY };
    setMousePosition({ x: mouseX, y: mouseY });
    
    // 如果已经有被吸附的连接点
    if (snappedHandle) {
      const distance = getDistanceToHandle(mouseX, mouseY, snappedHandle);
      
      if (distance > DISAPPEAR_THRESHOLD) {
        // 超出范围，释放吸附
        setSnappedHandle(null);
        setActiveHandle(null);
        originalHandlePosRef.current = null;
      }
      return;
    }
    
    // 检测是否达到吸附阈值
    const snapHandle = findClosestHandle(mouseX, mouseY, SNAP_THRESHOLD);
    if (snapHandle) {
      originalHandlePosRef.current = snapHandle;
      setSnappedHandle(snapHandle);
      return;
    }
    
    // 检测是否达到出现阈值
    const appearHandle = findClosestHandle(mouseX, mouseY, APPEAR_THRESHOLD);
    if (appearHandle && (!activeHandle || activeHandle.handleId !== appearHandle.handleId)) {
      setActiveHandle(appearHandle);
    } else if (!appearHandle && activeHandle) {
      setActiveHandle(null);
    }
  }, [snappedHandle, activeHandle, findClosestHandle, getDistanceToHandle]);
  
  /**
   * 鼠标释放处理
   */
  const handleMouseUp = useCallback(() => {
    if (snappedHandle) {
      // 检查是否在目标节点范围内
      const targetHandle = findClosestHandle(mousePosRef.current.x, mousePosRef.current.y, SNAP_THRESHOLD);
      
      if (targetHandle && targetHandle.nodeId !== snappedHandle.nodeId) {
        // 在目标连接点范围内，创建连线
        console.log('创建连线:', {
          source: snappedHandle.nodeId,
          target: targetHandle.nodeId,
        });
      }
      
      // 重置状态
      setSnappedHandle(null);
      setActiveHandle(null);
      originalHandlePosRef.current = null;
      setIsDragging(false);
    }
  }, [snappedHandle, findClosestHandle]);
  
  /**
   * 开始拖拽
   */
  const startDrag = useCallback((handle: HandleInfo) => {
    setIsDragging(true);
    setSnappedHandle(handle);
    originalHandlePosRef.current = handle;
  }, []);
  
  /**
   * 添加全局事件监听
   */
  useEffect(() => {
    const canvas = document.querySelector('.react-flow');
    if (!canvas) return;
    
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseup', handleMouseUp);
    
    return () => {
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);
  
  return {
    activeHandle,
    snappedHandle,
    isDragging,
    mousePosition,
    startDrag,
  };
};
```

- [ ] **Step 3: 在 CanvasContainer 中集成 Hook**

```typescript
// 在 CanvasContainer.tsx 顶部添加
import { useMagnetSnap } from './hooks/useMagnetSnap';

// 在 CanvasFlow 组件中添加
const MagnetSnapController = () => {
  useMagnetSnap();
  return null;
};

// 在 ReactFlow 后添加
<MagnetSnapController />
```

- [ ] **Step 4: 测试 Hook 基本功能**

打开浏览器控制台，观察鼠标移动时的状态变化：
- 靠近连接点时 `activeHandle` 应有值
- 足够近时 `snappedHandle` 应有值
- 鼠标移开后状态应重置

---

## Task 2: 增强 MagneticHandle 组件

**Files:**
- Modify: `frontend/src/views/Editor/Canvas/MagneticHandle.tsx`

- [ ] **Step 1: 添加新 props 和状态**

```typescript
// frontend/src/views/Editor/Canvas/MagneticHandle.tsx
import { memo, useState, useRef, useEffect } from 'react';
import type { HandleInfo } from './hooks/useMagnetSnap';

interface MagneticHandleProps {
  type: 'target' | 'source';
  position: 'left' | 'right';
  nodeId: string;
  isSelected: boolean;
  // 新增 props
  isActive?: boolean;           // 是否在显示范围内
  isSnapped?: boolean;         // 是否被吸附
  snapPosition?: { x: number; y: number }; // 吸附时的屏幕位置
  onStartDrag?: (handle: HandleInfo) => void; // 开始拖拽回调
}

const MagneticHandle = memo(({
  type,
  position,
  nodeId,
  isSelected,
  isActive = false,
  isSnapped = false,
  snapPosition,
  onStartDrag,
}: MagneticHandleProps) => {
  // ... 保留原有的状态逻辑
});
```

- [ ] **Step 2: 计算吸附位置**

```typescript
// 在组件内添加
const handleRef = useRef<HTMLDivElement>(null);
const [localPosition, setLocalPosition] = useState<{ x: number; y: number } | null>(null);

useEffect(() => {
  if (isSnapped && snapPosition && handleRef.current) {
    // 设置为固定定位，跟随鼠标
    handleRef.current.style.position = 'fixed';
    handleRef.current.style.left = `${snapPosition.x - 10}px`; // 10 = 宽度/2
    handleRef.current.style.top = `${snapPosition.y - 10}px`;
    handleRef.current.style.transform = 'none';
  } else {
    // 恢复为相对定位
    handleRef.current.style.position = 'absolute';
    handleRef.current.style.left = position === 'left' ? '-24px' : 'auto';
    handleRef.current.style.right = position === 'right' ? '-24px' : 'auto';
    handleRef.current.style.top = '50%';
    handleRef.current.style.transform = 'translateY(-50%)';
  }
}, [isSnapped, snapPosition, position]);
```

- [ ] **Step 3: 添加拖拽开始事件**

```typescript
const handleMouseDown = (e: React.MouseEvent) => {
  if (e.button !== 0) return; // 只响应左键
  
  const handleInfo: HandleInfo = {
    nodeId,
    handleId: `${nodeId}-${position}`,
    type,
    position,
    screenX: e.clientX,
    screenY: e.clientY,
  };
  
  onStartDrag?.(handleInfo);
};
```

- [ ] **Step 4: 更新渲染逻辑**

```typescript
// 更新 opacity 计算
const isVisible = isSelected || isActive || isSnapped;

return (
  <div
    ref={handleRef}
    onMouseDown={handleMouseDown}
    style={{
      ...getPositionStyle(),
      opacity: isVisible ? 1 : 0,
      transition: isSnapped ? 'none' : 'opacity 0.2s ease',
      cursor: isSnapped ? 'grabbing' : 'crosshair',
    }}
  >
    {/* SVG 保持不变 */}
  </div>
);
```

- [ ] **Step 5: 测试拖拽交互**

1. 鼠标靠近连接点
2. 吸附后按下鼠标左键
3. 拖拽鼠标，观察连接点是否跟随
4. 释放鼠标，检查是否创建连线

---

## Task 3: 集成到 CanvasContainer

**Files:**
- Modify: `frontend/src/views/Editor/Canvas/CanvasContainer.tsx`

- [ ] **Step 1: 导入 Hook**

```typescript
import { useMagnetSnap } from './hooks/useMagnetSnap';
```

- [ ] **Step 2: 创建控制器组件**

```typescript
const MagnetSnapController = () => {
  useMagnetSnap();
  return null;
};
```

- [ ] **Step 3: 在 ReactFlow 后添加控制器**

```typescript
<ReactFlow
  // ... 现有 props
>
  <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
  {isMiniMapVisible && <MiniMap ... />}
  <ContextMenu />
</ReactFlow>
<MagnetSnapController />
```

- [ ] **Step 4: 传递吸附状态给节点**

由于需要将吸附状态传递给每个节点组件，有两种方案：

**方案 A：使用 React Flow 的 useNodes hook**
**方案 B：将状态存储在 zustand store 中（推荐）**

建议在 `canvasStore.ts` 中添加吸附相关状态：

```typescript
// canvasStore.ts
interface CanvasState {
  // ... 现有状态
  activeHandle: HandleInfo | null;
  snappedHandle: HandleInfo | null;
  mousePosition: { x: number; y: number };
  setActiveHandle: (handle: HandleInfo | null) => void;
  setSnappedHandle: (handle: HandleInfo | null) => void;
  setMousePosition: (pos: { x: number; y: number }) => void;
}
```

- [ ] **Step 5: 修改节点组件接收状态**

在每个节点组件中，从 store 读取吸附状态并传递给 MagneticHandle：

```typescript
// 以 TextNode.tsx 为例
import { useCanvasStore } from '../../../store/canvasStore';

const TextNode = memo(({ data, selected, id }: NodeProps) => {
  const activeHandle = useCanvasStore(state => state.activeHandle);
  const snappedHandle = useCanvasStore(state => state.snappedHandle);
  
  const isThisHandleActive = activeHandle?.nodeId === id;
  const isThisHandleSnapped = snappedHandle?.nodeId === id && snappedHandle?.position === 'left';
  
  return (
    <div data-node-id={id}>
      <MagneticHandle
        type="target"
        position="left"
        nodeId={id}
        isSelected={selected || false}
        isActive={isThisHandleActive}
        isSnapped={isThisHandleSnapped}
        snapPosition={isThisHandleSnapped ? useCanvasStore.getState().mousePosition : undefined}
      />
      {/* ... */}
    </div>
  );
});
```

- [ ] **Step 6: 测试完整流程**

1. 启动前端服务器
2. 打开浏览器开发者工具
3. 验证以下交互：
   - [ ] 鼠标靠近节点连接点（40px内）时连接点出现
   - [ ] 鼠标更近（20px内）时连接点吸附跟随
   - [ ] 单击鼠标选中节点，连接点归位消失
   - [ ] 拖拽创建连线后释放，生成贝塞尔曲线连线
   - [ ] 拖拽释放时不在其他节点范围内，无反应

---

## Task 4: 优化和边界情况处理

**Files:**
- Modify: `frontend/src/views/Editor/Canvas/hooks/useMagnetSnap.ts`
- Modify: `frontend/src/views/Editor/Canvas/MagneticHandle.tsx`

- [ ] **Step 1: 处理快速移动鼠标**

在 useMagnetSnap 中添加节流：

```typescript
const lastMoveTime = useRef(0);
const THROTTLE_MS = 16; // 约60fps

const handleMouseMove = useCallback((e: MouseEvent) => {
  const now = Date.now();
  if (now - lastMoveTime.current < THROTTLE_MS) return;
  lastMoveTime.current = now;
  // ... 其余逻辑
}, [snappedHandle, activeHandle, findClosestHandle, getDistanceToHandle]);
```

- [ ] **Step 2: 处理缩放和拖动节点**

添加 viewport 变化监听：

```typescript
useEffect(() => {
  // viewport 变化时重置状态
  if (snappedHandle) {
    setSnappedHandle(null);
    setActiveHandle(null);
  }
}, [viewport]);
```

- [ ] **Step 3: 添加右键菜单显示逻辑**

在 handleMouseUp 中添加：

```typescript
const handleMouseUp = useCallback(() => {
  if (snappedHandle) {
    const targetHandle = findClosestHandle(mousePosRef.current.x, mousePosRef.current.y, SNAP_THRESHOLD);
    
    if (!targetHandle || targetHandle.nodeId === snappedHandle.nodeId) {
      // 不在任何节点范围内，显示右键菜单
      // 可以通过事件触发
      console.log('显示右键菜单');
    } else {
      // 创建连线
      console.log('创建连线');
    }
    
    setSnappedHandle(null);
    setActiveHandle(null);
  }
}, [snappedHandle, findClosestHandle]);
```

- [ ] **Step 4: 测试边界情况**

1. 快速移动鼠标
2. 缩放画布
3. 拖动节点
4. 同时操作多个节点

---

## Task 5: 验证成功标准

**Files:**
- 无文件变更，仅测试验证

- [ ] **Step 1: 功能验证清单**

在浏览器中逐项验证：

- [ ] 鼠标靠近连接点时平滑出现（opacity 过渡）
- [ ] 吸附后连接点跟随鼠标移动
- [ ] 单击选中节点，连接点归位并消失
- [ ] 拖拽后释放可创建连线（贝塞尔曲线）
- [ ] 拖拽释放时不在范围内无反应
- [ ] 性能流畅，无卡顿

- [ ] **Step 2: 提交代码**

```bash
cd frontend
git add -A
git commit -m "feat: 实现连接点动态吸附功能

- 添加 useMagnetSnap Hook 管理吸附逻辑
- 增强 MagneticHandle 支持吸附跟随
- 集成到 CanvasContainer
- 支持拖拽创建连线
- 使用贝塞尔曲线连线"
```

---

## 依赖关系

```
Task 1 (useMagnetSnap Hook)
    ↓
Task 2 (增强 MagneticHandle)
    ↓
Task 3 (集成到 CanvasContainer)
    ↓
Task 4 (优化和边界处理)
    ↓
Task 5 (验证和提交)
```

---

## 注意事项

1. **坐标系转换**：始终使用屏幕坐标（clientX/clientY）进行距离计算
2. **性能优化**：使用 `useRef` 存储频繁变化的值，避免不必要的重渲染
3. **状态管理**：吸附状态应提升到全局 store，便于在节点组件间共享
4. **React Flow 兼容性**：确保不影响 React Flow 原生的节点拖拽和连线功能
5. **TypeScript 类型**：保持类型安全，完整定义接口
