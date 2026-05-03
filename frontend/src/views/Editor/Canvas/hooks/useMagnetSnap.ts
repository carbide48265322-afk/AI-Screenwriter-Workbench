import { useState, useCallback, useRef, useEffect } from 'react';
import { useReactFlow } from '@xyflow/react';
import { useCanvasStore } from '../../../../store/canvasStore';

const APPEAR_THRESHOLD = 40;
const SNAP_THRESHOLD = 20;
const DISAPPEAR_THRESHOLD = 50;
const THROTTLE_MS = 16; // 约60fps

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

  const [isDragging, setIsDragging] = useState(false);

  const mousePosRef = useRef({ x: 0, y: 0 });
  const originalHandlePosRef = useRef<HandleInfo | null>(null);
  const lastMoveTime = useRef(0);

  const getCanvasBounds = useCallback(() => {
    const canvas = document.querySelector('.react-flow');
    if (!canvas) return null;
    return canvas.getBoundingClientRect();
  }, []);

  const getAllHandles = useCallback((): HandleInfo[] => {
    const bounds = getCanvasBounds();
    if (!bounds) return [];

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

    return handles;
  }, [getNodes, getCanvasBounds]);

  const getDistanceToHandle = useCallback((mouseX: number, mouseY: number, handle: HandleInfo): number => {
    const dx = mouseX - handle.screenX;
    const dy = mouseY - handle.screenY;
    return Math.sqrt(dx * dx + dy * dy);
  }, []);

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

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const now = Date.now();
    if (now - lastMoveTime.current < THROTTLE_MS) return;
    lastMoveTime.current = now;

    const mouseX = e.clientX;
    const mouseY = e.clientY;
    mousePosRef.current = { x: mouseX, y: mouseY };
    setMousePosition({ x: mouseX, y: mouseY });

    if (snappedHandle) {
      const distance = getDistanceToHandle(mouseX, mouseY, snappedHandle);

      if (distance > DISAPPEAR_THRESHOLD) {
        setSnappedHandle(null);
        setActiveHandle(null);
        originalHandlePosRef.current = null;
      }
      return;
    }

    const snapHandle = findClosestHandle(mouseX, mouseY, SNAP_THRESHOLD);
    if (snapHandle) {
      originalHandlePosRef.current = snapHandle;
      setSnappedHandle(snapHandle);
      return;
    }

    const appearHandle = findClosestHandle(mouseX, mouseY, APPEAR_THRESHOLD);
    if (appearHandle && (!activeHandle || activeHandle.handleId !== appearHandle.handleId)) {
      setActiveHandle(appearHandle);
    } else if (!appearHandle && activeHandle) {
      setActiveHandle(null);
    }
  }, [snappedHandle, activeHandle, findClosestHandle, getDistanceToHandle]);

  const handleMouseUp = useCallback(() => {
    if (snappedHandle) {
      const targetHandle = findClosestHandle(mousePosRef.current.x, mousePosRef.current.y, SNAP_THRESHOLD);

      if (targetHandle && targetHandle.nodeId !== snappedHandle.nodeId) {
        console.log('创建连线:', {
          source: snappedHandle.nodeId,
          target: targetHandle.nodeId,
        });
      }

      setSnappedHandle(null);
      setActiveHandle(null);
      originalHandlePosRef.current = null;
      setIsDragging(false);
    }
  }, [snappedHandle, findClosestHandle]);

  const startDrag = useCallback((handle: HandleInfo) => {
    setIsDragging(true);
    setSnappedHandle(handle);
    originalHandlePosRef.current = handle;
  }, []);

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
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mouseup', onMouseUp);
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
