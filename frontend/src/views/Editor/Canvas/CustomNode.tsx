import { memo, useMemo, useCallback } from 'react'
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

interface HandleData {
  nodeId: string
  handleId: string
  type: 'source' | 'target'
  position: 'left' | 'right'
  screenX: number
  screenY: number
}

const CustomNode = memo((props: NodeProps) => {
  const { selectedNodeId, activeHandle, snappedHandle, mousePosition } = useCanvasStore()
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

  const handles = useMemo((): HandleData[] => {
    return [
      {
        nodeId: props.id,
        handleId: `${props.id}-left`,
        type: 'target',
        position: 'left',
        screenX: -84,
        screenY: 0,
      },
      {
        nodeId: props.id,
        handleId: `${props.id}-right`,
        type: 'source',
        position: 'right',
        screenX: 84,
        screenY: 0,
      },
    ]
  }, [props.id])

  const isHandleActive = useCallback((handle: HandleData): boolean => {
    if (snappedHandle?.nodeId === handle.nodeId && snappedHandle?.position === handle.position) {
      return true
    }
    if (activeHandle?.nodeId === handle.nodeId && activeHandle?.position === handle.position) {
      return true
    }
    return isSelected
  }, [snappedHandle, activeHandle, isSelected])

  const isHandleSnapped = useCallback((handle: HandleData): boolean => {
    return snappedHandle?.nodeId === handle.nodeId && snappedHandle?.position === handle.position
  }, [snappedHandle])

  return (
    <div 
      className="relative"
      style={{
        filter: isSelected ? 'drop-shadow(0 0 8px rgba(59, 130, 246, 0.5))' : 'none',
        transition: 'filter 0.2s',
      }}
    >
      {/* Handle 层 - 在节点外部 */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          overflow: 'visible',
          zIndex: 10,
        }}
      >
        {handles.map(handle => {
          const isSnapped = isHandleSnapped(handle)
          const isActive = isHandleActive(handle)
          const shouldShow = isSnapped || isActive

          if (isSnapped) {
            return (
              <div
                key={handle.handleId}
                style={{
                  position: 'fixed',
                  left: mousePosition.x - 70,
                  top: mousePosition.y - 70,
                  width: '140px',
                  height: '140px',
                  cursor: 'grabbing',
                  pointerEvents: 'auto',
                  zIndex: 1000,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle cx="10" cy="10" r="8" stroke="#3b82f6" strokeWidth="2" fill="transparent" />
                  <line x1="10" y1="5" x2="10" y2="15" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" />
                  <line x1="5" y1="10" x2="15" y2="10" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
            )
          }

          const positionStyle = handle.position === 'left'
            ? { left: handle.screenX, top: '50%', transform: 'translateY(-50%)' }
            : { right: -handle.screenX, top: '50%', transform: 'translateY(-50%)' }

          return (
            <div
              key={handle.handleId}
              style={{
                position: 'absolute',
                ...positionStyle,
                width: '140px',
                height: '140px',
                cursor: 'crosshair',
                pointerEvents: shouldShow ? 'auto' : 'none',
                opacity: shouldShow ? 1 : 0,
                transition: 'opacity 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle cx="10" cy="10" r="8" stroke="#64718b" strokeWidth="2" fill="transparent" />
                <line x1="10" y1="5" x2="10" y2="15" stroke="#64718b" strokeWidth="2" strokeLinecap="round" />
                <line x1="5" y1="10" x2="15" y2="10" stroke="#64718b" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
          )
        })}
      </div>

      {/* 节点内容 */}
      <NodeComponent {...props} />
      
      {/* 聊天面板 */}
      {isSelected && <NodeChatPanel node={nodeData} />}
    </div>
  )
})

CustomNode.displayName = 'CustomNode'

export default CustomNode
