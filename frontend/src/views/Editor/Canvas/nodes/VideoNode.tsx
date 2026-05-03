import { memo } from 'react'
import type { NodeProps } from '@xyflow/react'
import MagneticHandle from '../MagneticHandle'
import { useCanvasStore } from '../../../../store/canvasStore'

const VideoNode = memo(({ data, selected, id }: NodeProps) => {
  const title = data?.title || '未命名视频'
  const content = data?.content as {
    url?: string
    thumbnail?: string
    duration?: string
    resolution?: string
    fps?: number
  } || {}

  const activeHandle = useCanvasStore(state => state.activeHandle)
  const snappedHandle = useCanvasStore(state => state.snappedHandle)
  const mousePosition = useCanvasStore(state => state.mousePosition)

  const leftHandleActive = activeHandle?.nodeId === id && activeHandle?.position === 'left'
  const leftHandleSnapped = snappedHandle?.nodeId === id && snappedHandle?.position === 'left'
  const rightHandleActive = activeHandle?.nodeId === id && activeHandle?.position === 'right'
  const rightHandleSnapped = snappedHandle?.nodeId === id && snappedHandle?.position === 'right'

  return (
    <div
      data-node-id={id}
      style={{
        position: 'relative',
        padding: '16px',
        borderRadius: '16px',
        border: selected ? '2px solid #3b82f6' : '2px solid rgba(255, 255, 255, 0.1)',
        backgroundColor: '#1e293b',
        color: 'white',
        minWidth: '320px',
        maxWidth: '400px',
        boxShadow: selected ? '0 0 20px rgba(59, 130, 246, 0.3)' : '0 4px 6px -1px rgb(0 0 0 / 0.3)',
        transition: 'all 0.2s',
        overflow: 'visible',
      }}
    >
      <MagneticHandle type="target" position="left" nodeId={id} isSelected={selected || false} isActive={leftHandleActive} isSnapped={leftHandleSnapped} snapPosition={leftHandleSnapped ? mousePosition : undefined} />

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
        <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="23 7 16 12 23 17 23 7"></polygon>
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
          </svg>
        </div>
        <span style={{ fontSize: '11px', fontWeight: 500, padding: '2px 6px', backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: '4px', color: '#94a3b8' }}>
          视频
        </span>
      </div>

      <div style={{
        width: '100%',
        height: '180px',
        borderRadius: '8px',
        overflow: 'hidden',
        marginBottom: '12px',
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
        position: 'relative',
      }}>
        {content.thumbnail ? (
          <img
            src={content.thumbnail}
            alt={String(title)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: 'rgba(255, 255, 255, 0.2)' }}>
              <polygon points="23 7 16 12 23 17 23 7"></polygon>
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
            </svg>
          </div>
        )}
        <div style={{
          position: 'absolute',
          bottom: '8px',
          right: '8px',
          padding: '4px 8px',
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          borderRadius: '4px',
          fontSize: '12px',
          color: 'white',
        }}>
          {content.duration || '00:00'}
        </div>
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '48px',
          height: '48px',
          borderRadius: '50%',
          backgroundColor: 'rgba(255, 255, 255, 0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
            <polygon points="5 3 19 12 5 21 5 3"></polygon>
          </svg>
        </div>
      </div>

      <h3 style={{ fontWeight: 600, fontSize: '16px', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {String(title)}
      </h3>

      {(content.resolution || content.fps) && (
        <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
          {content.resolution && (
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              {content.resolution}
            </span>
          )}
          {content.fps && (
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              {content.fps} FPS
            </span>
          )}
        </div>
      )}

      <MagneticHandle type="source" position="right" nodeId={id} isSelected={selected || false} isActive={rightHandleActive} isSnapped={rightHandleSnapped} snapPosition={rightHandleSnapped ? mousePosition : undefined} />
    </div>
  )
})

VideoNode.displayName = 'VideoNode'

export default VideoNode
