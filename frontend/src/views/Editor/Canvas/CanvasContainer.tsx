import { useCallback, useRef } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  MiniMap,
  useOnViewportChange,
  type NodeChange,
  type EdgeChange,
  type Connection as RFConnection,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useCanvasStore } from '../../../store/canvasStore';
import { debounce } from '../../../lib/utils';
import CustomNode from './CustomNode';
import { ContextMenu } from './ContextMenu';
import { BottomToolbar } from '../Toolbar/BottomToolbar';
import { useMagnetSnap } from './hooks/useMagnetSnap';

const nodeTypes = {
  text: CustomNode,
  image: CustomNode,
  video: CustomNode,
  video_composite: CustomNode,
  audio: CustomNode,
  script: CustomNode,
};

const defaultViewport = { x: 0, y: 0, zoom: 0.5 };

const MagnetSnapController = () => {
  useMagnetSnap();
  return null;
};

const CanvasFlow = () => {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const {
    nodes: storeNodes,
    edges: storeEdges,
    setNodes: setStoreNodes,
    setEdges: setStoreEdges,
    setSelectedNodeId,
    setViewport,
    showContextMenu,
    isSnapEnabled,
    isMiniMapVisible,
  } = useCanvasStore();
  
  const debouncedSave = useCallback(
    debounce(() => {
      console.log('Auto-saving canvas state...');
    }, 500),
    []
  );
  
  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setStoreNodes((prevNodes) => applyNodeChanges(changes, prevNodes as any) as any);
      if (changes.some((c) => c.type === 'position' && !c.dragging)) {
        debouncedSave();
      }
    },
    [setStoreNodes, debouncedSave]
  );
  
  const handleEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setStoreEdges((prevEdges) => applyEdgeChanges(changes, prevEdges as any) as any);
      debouncedSave();
    },
    [setStoreEdges, debouncedSave]
  );
  
  const onConnect = useCallback(
    (params: RFConnection) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setStoreEdges((prevEdges) => addEdge(params, prevEdges as any) as any);
      debouncedSave();
    },
    [setStoreEdges, debouncedSave]
  );
  
  const onNodeClick = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (_event: React.MouseEvent, node: any) => {
      setSelectedNodeId(node.id);
    },
    [setSelectedNodeId]
  );
  
  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
  }, [setSelectedNodeId]);
  
  const onNodeContextMenu = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (event: React.MouseEvent, node: any) => {
      event.preventDefault();
      showContextMenu(node.id, event.clientX, event.clientY);
    },
    [showContextMenu]
  );

  const onPaneContextMenu = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (event: any) => {
      event.preventDefault();
      showContextMenu(null, event.clientX, event.clientY);
    },
    [showContextMenu]
  );
  
  useOnViewportChange({
    onEnd: (viewport) => {
      setViewport(viewport);
      debouncedSave();
    },
  });

  return (
    <div ref={reactFlowWrapper} className="w-full h-full relative">
      <ReactFlow
        nodes={storeNodes}
        edges={storeEdges}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        onNodeContextMenu={onNodeContextMenu}
        onPaneContextMenu={onPaneContextMenu}
        nodeTypes={nodeTypes}
        defaultViewport={defaultViewport}
        minZoom={0.1}
        maxZoom={2}
        fitView
        snapToGrid={isSnapEnabled}
        snapGrid={[15, 15]}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
        {isMiniMapVisible && (
          <MiniMap
            nodeStrokeWidth={3}
            zoomable
            pannable
            className="bg-gray-100"
          />
        )}
        <ContextMenu />
        <MagnetSnapController />
      </ReactFlow>
    </div>
  );
};

const CanvasContainer = () => {
  return (
    <div className="w-full h-full">
      <ReactFlowProvider>
        <CanvasFlow />
        <BottomToolbar />
      </ReactFlowProvider>
    </div>
  );
};

export default CanvasContainer;
