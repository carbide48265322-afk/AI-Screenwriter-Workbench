# 连接点动态吸附功能设计

## 概述

实现类似 draw.io 的连接点动态吸附交互：鼠标靠近节点连接点时，连接点出现并吸附跟随鼠标，支持拖拽创建连线。

## 交互流程

```
鼠标靠近(40px) → 连接点出现 → 鼠标更近(20px) → 连接点吸附跟随
                                              ↓
                              ┌───────────────┴───────────────┐
                              ↓                               ↓
                         单击释放                         拖拽后释放
                    （选中节点，连接点归位）              ↓
                                              ┌──────────────┴──────────────┐
                                              ↓                             ↓
                                    在其他节点吸附范围内         不在任何节点吸附范围内
                                    （创建连线，连接点归位）     （显示右键菜单）
```

## 技术架构

### 组件结构

| 组件 | 职责 |
|------|------|
| `useMagnetSnap` Hook | 监听全局鼠标移动，计算吸附状态，管理拖拽连线 |
| `MagneticHandle` 组件 | 渲染连接点，响应吸附状态变化，处理拖拽事件 |
| `CanvasContainer` | 集成 Hook，连接 React Flow 状态 |

### 关键参数

- 出现阈值：40px（鼠标距离连接点40px内时显示）
- 吸附阈值：20px（鼠标距离连接点20px内时吸附跟随）
- 消失阈值：50px（吸附后鼠标移出50px时释放）

### 数据流

```
鼠标移动 → useMagnetSnap 计算距离 → 更新 activeHandle/snappedHandle 状态
                                          ↓
                              MagneticHandle 接收状态 → 更新位置（跟随鼠标）
                                          ↓
                              拖拽释放 → 创建连线 或 显示菜单
```

## 实现细节

### 1. useMagnetSnap Hook

```typescript
interface MagnetSnapState {
  activeHandle: HandleInfo | null;    // 当前激活的连接点（显示状态）
  snappedHandle: HandleInfo | null;   // 被吸附的连接点（跟随鼠标）
  isDragging: boolean;                // 是否正在拖拽创建连线
  dragStartHandle: HandleInfo | null; // 拖拽起始连接点
  mousePosition: { x: number; y: number }; // 当前鼠标位置
}

interface HandleInfo {
  nodeId: string;
  handleId: string;
  type: 'source' | 'target';
  position: 'left' | 'right';
  originalX: number;  // 原始位置 X
  originalY: number;  // 原始位置 Y
}
```

核心逻辑：
1. 监听 canvas 上的 mousemove 事件
2. 计算鼠标与所有连接点的距离
3. 根据阈值更新状态
4. 处理拖拽和释放事件

### 2. MagneticHandle 组件增强

新增 props：
```typescript
interface MagneticHandleProps {
  type: 'target' | 'source';
  position: 'left' | 'right';
  nodeId: string;
  isSelected: boolean;
  // 新增
  isActive: boolean;      // 是否在显示范围内
  isSnapped: boolean;     // 是否被吸附
  snapPosition?: { x: number; y: number }; // 吸附时的位置
}
```

位置计算：
- 默认位置：节点边缘外侧 24px
- 吸附位置：跟随鼠标（通过 CSS transform 或绝对定位实现）

### 3. 连线创建

使用 React Flow 的 `onConnect` API：
- 拖拽结束时检测目标连接点
- 在范围内：调用 `onConnect` 创建贝塞尔曲线连线
- 不在范围内：显示右键菜单（可选操作）

### 4. 坐标系转换

需要处理两种坐标系：
- 屏幕坐标：鼠标事件 clientX/clientY
- 画布坐标：考虑 viewport 偏移和缩放

```typescript
const screenToCanvas = (screenX: number, screenY: number) => {
  const { x, y, zoom } = viewport;
  return {
    x: (screenX - bounds.left - x) / zoom,
    y: (screenY - bounds.top - y) / zoom,
  };
};
```

## 文件变更

| 文件 | 变更类型 | 说明 |
|------|----------|------|
| `Canvas/hooks/useMagnetSnap.ts` | 新建 | 吸附逻辑 Hook |
| `Canvas/MagneticHandle.tsx` | 修改 | 增强支持吸附跟随 |
| `Canvas/CanvasContainer.tsx` | 修改 | 集成 useMagnetSnap |
| `store/canvasStore.ts` | 修改 | 添加吸附状态（可选） |

## 连线样式

使用 React Flow 默认的贝塞尔曲线（Bezier Edge），平滑美观。

## 边界情况

1. 多个连接点同时在范围内：选择最近的
2. 缩放时：重新计算连接点位置
3. 节点拖动时：更新连接点位置
4. 快速移动鼠标：确保状态同步

## 成功标准

- [ ] 鼠标靠近连接点时平滑出现
- [ ] 吸附后连接点跟随鼠标移动
- [ ] 单击选中节点，连接点归位
- [ ] 拖拽后释放可创建连线
- [ ] 连线为贝塞尔曲线
- [ ] 不在范围内释放显示菜单
