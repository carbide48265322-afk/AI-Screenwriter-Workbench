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
    setNodes: setStoreNodes,
    setEdges: setStoreEdges,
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
      setStoreNodes(nodes => {
        let updatedNodes = [...nodes]
        for (const change of changes) {
          if (change.type === 'position') {
            const idx = updatedNodes.findIndex(n => n.id === change.id)
            if (idx !== -1 && change.position) {
              updatedNodes[idx] = { ...updatedNodes[idx], position: change.position }
            }
          }
        }
        return updatedNodes
      })
      if (changes.some((c) => c.type === 'position' && !c.dragging)) {
        debouncedSave()
      }
    },
    [onNodesChange, setStoreNodes, debouncedSave]
  )
  
  const handleEdgesChange = useCallback(
    (changes: EdgeChange<RFEdge>[]) => {
      onEdgesChange(changes)
      setStoreEdges(edges => {
        let updatedEdges = [...edges]
        for (const change of changes) {
          if (change.type === 'remove') {
            updatedEdges = updatedEdges.filter(e => e.id !== change.id)
          }
        }
        return updatedEdges
      })
      debouncedSave()
    },
    [onEdgesChange, setStoreEdges, debouncedSave]
  )
  
  const onConnect = useCallback(
    (params: RFConnection) => {
      setEdges((prevEdges) => {
        const newEdges = addEdge(params, prevEdges)
        setStoreEdges(newEdges)
        return newEdges
      })
      debouncedSave()
    },
    [setEdges, setStoreEdges, debouncedSave]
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
