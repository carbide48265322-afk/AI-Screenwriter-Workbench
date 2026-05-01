import type { Node, Edge } from '@xyflow/react'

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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type RFNode = Node<any>
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type RFEdge = Edge<any>

export interface CanvasData {
  nodes: RFNode[]
  edges: RFEdge[]
  viewport: Viewport
}
