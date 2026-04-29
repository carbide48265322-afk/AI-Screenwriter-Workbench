import { useCallback } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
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
import type { RFNode, RFEdge } from '../../../types/canvas'

const nodeTypes = {}

const edgeTypes = {}

const defaultViewport = { x: 0, y: 0, zoom: 1 }

const CanvasFlow = () => {
  const {
    nodes: storeNodes,
    edges: storeEdges,
    setViewport,
  } = useCanvasStore()
  
  const [nodes, , onNodesChange] = useNodesState<RFNode>(storeNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState<RFEdge>(storeEdges)
  
  const debouncedSave = useCallback(
    debounce(() => {
      console.log('Auto-saving canvas state...')
    }, 500),
    []
  )
  
  const handleNodesChange = useCallback(
    (changes: NodeChange<RFNode>[]) => {
      onNodesChange(changes)
      if (changes.some((c) => c.type === 'position' && !c.dragging)) {
        debouncedSave()
      }
    },
    [onNodesChange, debouncedSave]
  )
  
  const handleEdgesChange = useCallback(
    (changes: EdgeChange<RFEdge>[]) => {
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
    <ReactFlow<RFNode, RFEdge>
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
  )
}

const CanvasContainer = () => {
  return (
    <div className="w-full h-full">
      <ReactFlowProvider>
        <CanvasFlow />
      </ReactFlowProvider>
    </div>
  )
}

export default CanvasContainer
