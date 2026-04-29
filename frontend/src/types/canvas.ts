import type { Node, Edge } from '@xyflow/react'
import type { Node as AppNode, NodeType } from './node'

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

export interface RFNodeData {
  appNode: AppNode
  [key: string]: unknown
}

export type RFNode = Node<RFNodeData, NodeType | 'default'>
export type RFEdge = Edge

export interface CanvasData {
  nodes: RFNode[]
  edges: RFEdge[]
  viewport: Viewport
}
