import { memo } from 'react'
import type { NodeProps } from '@xyflow/react'
import MagneticHandle from '../MagneticHandle'
import { useCanvasStore } from '../../../../store/canvasStore'

const VideoCompositeNode = memo(({ data, selected, id }: NodeProps) => {
  const title = data?.title || '未命名视频合成'
  
  const activeHandle = useCanvasStore(state => state.activeHandle)
  const snappedHandle = useCanvasStore(state => state.snappedHandle)
  const mousePosition = useCanvasStore(state => state.mousePosition)
  
  const leftHandleActive = activeHandle?.nodeId === id && activeHandle?.position === 'left'
  const leftHandleSnapped = snappedHandle?.nodeId === id && snappedHandle?.position === 'left'
  const rightHandleActive = activeHandle?.nodeId === id && activeHandle?.position === 'right'
  const rightHandleSnapped = snappedHandle?.nodeId === id && snappedHandle?.position === 'right'
  const content = data?.content as {
    status?: 'pending' | 'processing' | 'completed' | 'failed'
    progress?: number
    output_url?: string
  } || {}

  const getStatusColor = () => {
    switch (content.status) {
      case 'completed': return '#22c55e'
      case 'processing': return '#3b82f6'
      case 'failed': return '#ef4444'
      default: return '#64748b'
    }
  }

  const getStatusText = () => {
    switch (content.status) {
      case 'completed': return '已完成'
      case 'processing': return '处理中'
      case 'failed': return '失败'
      default: return '等待中'
    }
  }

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
            <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
            <line x1="7" y1="2" x2="7" y2="22"></line>
            <line x1="17" y1="2" x2="17" y2="22"></line>
            <line x1="2" y1="12" x2="22" y2="12"></line>
          </svg>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11px', fontWeight: 500, padding: '2px 6px', backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: '4px', color: '#94a3b8' }}>
            视频合成
          </span>
          <span style={{ fontSize: '10px', fontWeight: 500, padding: '2px 6px', backgroundColor: 'rgba(59, 130, 246, 0.2)', borderRadius: '4px', color: '#60a5fa' }}>
            Beta
          </span>
        </div>
      </div>

      <h3 style={{ fontWeight: 600, fontSize: '16px', margin: 0, marginBottom: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {String(title)}
      </h3>

      <div style={{
        padding: '12px',
        backgroundColor: 'rgba(0, 0, 0, 0.2)',
        borderRadius: '8px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontSize: '13px', color: '#94a3b8' }}>状态</span>
          <span style={{
            fontSize: '13px',
            fontWeight: 500,
            color: getStatusColor(),
          }}>
            {getStatusText()}
          </span>
        </div>

        {content.status === 'processing' && typeof content.progress === 'number' && (
          <div>
            <div style={{
              width: '100%',
              height: '4px',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              borderRadius: '2px',
              overflow: 'hidden',
            }}>
              <div style={{
                width: `${content.progress}%`,
                height: '100%',
                backgroundColor: '#3b82f6',
                transition: 'width 0.3s',
              }} />
            </div>
            <span style={{ fontSize: '12px', color: '#64748b', marginTop: '4px', display: 'block' }}>
              {content.progress}%
            </span>
          </div>
        )}
      </div>

      <MagneticHandle type="source" position="right" nodeId={id} isSelected={selected || false} isActive={rightHandleActive} isSnapped={rightHandleSnapped} snapPosition={rightHandleSnapped ? mousePosition : undefined} />
    </div>
  )
})

VideoCompositeNode.displayName = 'VideoCompositeNode'

export default VideoCompositeNode
