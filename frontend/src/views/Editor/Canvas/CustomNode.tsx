import { memo } from 'react'
import type { NodeProps } from '@xyflow/react'
import type { Node } from '../../../types/node'
import { useCanvasStore } from '../../../store/canvasStore'
import NodeChatPanel from './NodeChatPanel'
import TextNode from './nodes/TextNode'
import ImageNode from './nodes/ImageNode'
import VideoNode from './nodes/VideoNode'
import VideoCompositeNode from './nodes/VideoCompositeNode'
import AudioNode from './nodes/AudioNode'
import ScriptNode from './nodes/ScriptNode'

const nodeComponents = {
  text: TextNode,
  image: ImageNode,
  video: VideoNode,
  video_composite: VideoCompositeNode,
  audio: AudioNode,
  script: ScriptNode,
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
