import { memo } from 'react'
import type { NodeProps } from '@xyflow/react'
import type { Node } from '../../../types/node'
import { useCanvasStore } from '../../../store/canvasStore'
import NodeChatPanel from './NodeChatPanel'
import OutlineNode from './nodes/OutlineNode'
import ActNode from './nodes/ActNode'
import EpisodeNode from './nodes/EpisodeNode'
import ScriptNode from './nodes/ScriptNode'
import ShotNode from './nodes/ShotNode'
import CharacterNode from './nodes/CharacterNode'
import SceneNode from './nodes/SceneNode'

const nodeComponents = {
  outline: OutlineNode,
  act: ActNode,
  episode: EpisodeNode,
  script: ScriptNode,
  shot: ShotNode,
  character: CharacterNode,
  scene: SceneNode,
} as const

const CustomNode = memo((props: NodeProps) => {
  const { selectedNodeId } = useCanvasStore()
  const NodeComponent = nodeComponents[props.type as keyof typeof nodeComponents]
  const isSelected = selectedNodeId === props.id

  if (!NodeComponent) {
    console.warn(`Unknown node type: ${props.type}`)
    return (
      <div className="px-4 py-2 bg-gray-200 rounded border border-gray-400">
        <p className="text-sm text-gray-600">Unknown node type</p>
      </div>
    )
  }

  const nodeData = props.data as unknown as Node

  return (
    <div 
      className="relative"
      style={{
        filter: isSelected ? 'drop-shadow(0 0 8px rgba(59, 130, 246, 0.5))' : 'none',
        transition: 'filter 0.2s',
      }}
    >
      <NodeComponent {...props} />
      {isSelected && <NodeChatPanel node={nodeData} />}
    </div>
  )
})

CustomNode.displayName = 'CustomNode'

export default CustomNode
