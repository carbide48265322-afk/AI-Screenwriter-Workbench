export type NodeType = 'outline' | 'act' | 'episode' | 'script' | 'shot' | 'character' | 'scene'

export type AIStatus = 'none' | 'pending' | 'generating' | 'done' | 'failed'

export interface NodeContent {
  summary?: string
  content?: string
  [key: string]: unknown
}

export interface CharacterContent {
  name: string
  role: string
  age?: number
  appearance?: string
  personality?: string
}

export interface SceneContent {
  name: string
  type: 'interior' | 'exterior'
  description?: string
}

export interface ScriptContent {
  dialogue?: string
  action?: string
  scene_heading?: string
}

export interface ShotContent {
  shot_number: number
  description: string
  camera_angle?: string
  duration?: number
  prompt?: string
}

export interface Node {
  id: string
  project_id: string
  parent_id: string | null
  type: NodeType
  title: string
  sort_order: number
  content: NodeContent | CharacterContent | SceneContent | ScriptContent | ShotContent
  meta: Record<string, unknown>
  version: number
  ai_status: AIStatus
  created_at: string
  updated_at: string
}

export interface NodeTree extends Node {
  children: NodeTree[]
}
