import { memo } from 'react'
import type { NodeProps } from '@xyflow/react'
import MagneticHandle from '../MagneticHandle'
import { useCanvasStore } from '../../../../store/canvasStore'

const ImageNode = memo(({ data, selected, id }: NodeProps) => {
  const title = data?.title || '未命名图片'
  const content = data?.content as { url?: string; width?: number; height?: number; size?: string } || {}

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
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <circle cx="8.5" cy="8.5" r="1.5"></circle>
            <polyline points="21 15 16 10 5 21"></polyline>
          </svg>
        </div>
        <span style={{ fontSize: '11px', fontWeight: 500, padding: '2px 6px', backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: '4px', color: '#94a3b8' }}>
          图片
        </span>
      </div>

      {content.url ? (
        <div style={{
          width: '100%',
          height: '160px',
          borderRadius: '8px',
          overflow: 'hidden',
          marginBottom: '12px',
          backgroundColor: 'rgba(0, 0, 0, 0.2)',
        }}>
          <img
            src={content.url}
            alt={String(title)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      ) : (
        <div style={{
          width: '100%',
          height: '160px',
          borderRadius: '8px',
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          marginBottom: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: 'rgba(255, 255, 255, 0.2)' }}>
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <circle cx="8.5" cy="8.5" r="1.5"></circle>
            <polyline points="21 15 16 10 5 21"></polyline>
          </svg>
        </div>
      )}

      <h3 style={{ fontWeight: 600, fontSize: '16px', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {String(title)}
      </h3>

      {(content.width || content.height || content.size) && (
        <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
          {content.width && content.height && (
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              {content.width} × {content.height}
            </span>
          )}
          {content.size && (
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              {content.size}
            </span>
          )}
        </div>
      )}

      <MagneticHandle type="source" position="right" nodeId={id} isSelected={selected || false} isActive={rightHandleActive} isSnapped={rightHandleSnapped} snapPosition={rightHandleSnapped ? mousePosition : undefined} />
    </div>
  )
})

ImageNode.displayName = 'ImageNode'

export default ImageNode
