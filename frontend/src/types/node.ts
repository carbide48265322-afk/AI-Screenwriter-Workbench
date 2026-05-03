export type NodeType = 'text' | 'image' | 'video' | 'video_composite' | 'audio' | 'script'

export type AIStatus = 'none' | 'pending' | 'generating' | 'done' | 'failed'

export interface NodeContent {
  summary?: string
  content?: string
  [key: string]: unknown
}

export interface Node {
  id: string
  project_id: string
  parent_id: string | null
  type: NodeType
  title: string
  sort_order: number
  content: NodeContent
  meta: Record<string, unknown>
  version: number
  ai_status: AIStatus
  created_at: string
  updated_at: string
}

export interface NodeTree extends Node {
  children: NodeTree[]
}
