import { useCallback, useRef, useEffect } from 'react';
import { useReactFlow } from '@xyflow/react';
import { useCanvasStore } from '../../../../store/canvasStore';

const APPEAR_THRESHOLD = 40;
const SNAP_THRESHOLD = 20;
const DISAPPEAR_THRESHOLD = 50;

export interface HandleInfo {
  nodeId: string;
  handleId: string;
  type: 'source' | 'target';
  position: 'left' | 'right' | 'top' | 'bottom';
  screenX: number;
  screenY: number;
}

export interface MagnetSnapState {
  activeHandle: HandleInfo | null;
  snappedHandle: HandleInfo | null;
  isDragging: boolean;
  mousePosition: { x: number; y: number };
}

export const useMagnetSnap = () => {
  const { getNodes } = useReactFlow();

  const setActiveHandle = useCanvasStore(state => state.setActiveHandle);
  const setSnappedHandle = useCanvasStore(state => state.setSnappedHandle);
  const setMousePosition = useCanvasStore(state => state.setMousePosition);
  const activeHandle = useCanvasStore(state => state.activeHandle);
  const snappedHandle = useCanvasStore(state => state.snappedHandle);
  const viewport = useCanvasStore(state => state.viewport);
  const mousePosition = useCanvasStore(state => state.mousePosition);

  const mousePosRef = useRef({ x: 0, y: 0 });
  const originalHandlePosRef = useRef<HandleInfo | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);
  const lastHandlesRef = useRef<HandleInfo[]>([]);

  // 1. 距离计算基准确保正确 - 使用屏幕坐标直接计算
  const getDistance = useCallback((mouseX: number, mouseY: number, handleX: number, handleY: number): number => {
    const dx = mouseX - handleX;
    const dy = mouseY - handleY;
    return Math.sqrt(dx * dx + dy * dy);
  }, []);

  // 2. 获取所有连接点 - 缓存上次结果
  const getAllHandles = useCallback((): HandleInfo[] => {
    const nodes = getNodes();
    const handles: HandleInfo[] = [];

    nodes.forEach(node => {
      const nodeElement = document.querySelector(`[data-node-id="${node.id}"]`);
      if (!nodeElement) return;

      const nodeRect = nodeElement.getBoundingClientRect();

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

    lastHandlesRef.current = handles;
    return handles;
  }, [getNodes]);

  // 3. 性能优化：核心更新逻辑，只调用一次 getAllHandles
  const updateState = useCallback(() => {
    const mouseX = mousePosRef.current.x;
    const mouseY = mousePosRef.current.y;

    setMousePosition({ x: mouseX, y: mouseY });

    if (snappedHandle) {
      // 吸附状态：跟随鼠标
      const updatedHandle: HandleInfo = {
        ...snappedHandle,
        screenX: mouseX,
        screenY: mouseY,
      };
      setSnappedHandle(updatedHandle);

      // 检查是否超出原始位置范围
      const original = originalHandlePosRef.current || snappedHandle;
      const distance = getDistance(mouseX, mouseY, original.screenX, original.screenY);

      if (distance > DISAPPEAR_THRESHOLD) {
        setSnappedHandle(null);
        setActiveHandle(null);
        originalHandlePosRef.current = null;
        isDraggingRef.current = false;
      }
      
      animationFrameRef.current = null;
      return;
    }

    // 性能优化：只调用一次 getAllHandles
    const handles = getAllHandles();
    let minSnapDist = SNAP_THRESHOLD;
    let snapHandle: HandleInfo | null = null;
    let minAppearDist = APPEAR_THRESHOLD;
    let appearHandle: HandleInfo | null = null;

    // 一次遍历找出所有候选
    for (const handle of handles) {
      const distance = getDistance(mouseX, mouseY, handle.screenX, handle.screenY);
      
      if (distance < minSnapDist) {
        minSnapDist = distance;
        snapHandle = handle;
      } else if (distance < minAppearDist) {
        minAppearDist = distance;
        appearHandle = handle;
      }
    }

    // 优先处理吸附
    if (snapHandle) {
      originalHandlePosRef.current = snapHandle;
      setSnappedHandle(snapHandle);
      animationFrameRef.current = null;
      return;
    }

    // 处理显示/隐藏
    if (appearHandle) {
      if (!activeHandle || activeHandle.handleId !== appearHandle.handleId) {
        setActiveHandle(appearHandle);
      }
    } else if (activeHandle) {
      setActiveHandle(null);
    }

    animationFrameRef.current = null;
  }, [snappedHandle, activeHandle, getAllHandles, getDistance, setActiveHandle, setSnappedHandle, setMousePosition]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    mousePosRef.current = { x: e.clientX, y: e.clientY };

    if (!animationFrameRef.current) {
      animationFrameRef.current = requestAnimationFrame(updateState);
    }
  }, [updateState]);

  const handleMouseUp = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (snappedHandle) {
      const handles = lastHandlesRef.current.length > 0 ? lastHandlesRef.current : getAllHandles();
      let targetHandle: HandleInfo | null = null;
      let minDistance = SNAP_THRESHOLD;

      for (const handle of handles) {
        const distance = getDistance(mousePosRef.current.x, mousePosRef.current.y, handle.screenX, handle.screenY);
        if (distance < minDistance && handle.nodeId !== snappedHandle.nodeId) {
          minDistance = distance;
          targetHandle = handle;
        }
      }

      if (targetHandle) {
        console.log('创建连线:', {
          source: snappedHandle.nodeId,
          target: targetHandle.nodeId,
        });
      }

      setSnappedHandle(null);
      setActiveHandle(null);
      originalHandlePosRef.current = null;
      isDraggingRef.current = false;
    }
  }, [snappedHandle, getAllHandles, getDistance, setActiveHandle, setSnappedHandle]);

  const startDrag = useCallback((handle: HandleInfo) => {
    isDraggingRef.current = true;
    setSnappedHandle(handle);
    originalHandlePosRef.current = handle;
  }, [setSnappedHandle]);

  useEffect(() => {
    setSnappedHandle(null);
    setActiveHandle(null);
  }, [viewport, setSnappedHandle, setActiveHandle]);

  useEffect(() => {
    const canvas = document.querySelector('.react-flow');
    if (!canvas) return;

    const onMouseMove = (e: Event) => handleMouseMove(e as MouseEvent);
    const onMouseUp = () => handleMouseUp();

    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseup', onMouseUp);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mouseup', onMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  return {
    activeHandle,
    snappedHandle,
    isDragging: isDraggingRef.current,
    mousePosition,
    startDrag,
  };
};
