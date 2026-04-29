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
        data: { appNode: node },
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
