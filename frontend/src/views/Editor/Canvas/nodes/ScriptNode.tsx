import { memo } from 'react'
import type { NodeProps } from '@xyflow/react'
import MagneticHandle from '../MagneticHandle'
import { useCanvasStore } from '../../../../store/canvasStore'

const ScriptNode = memo(({ data, selected, id }: NodeProps) => {
  const title = data?.title || '未命名脚本'
  const content = data?.content as {
    code?: string
    language?: string
    lines?: number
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
            <polyline points="16 18 22 12 16 6"></polyline>
            <polyline points="8 6 2 12 8 18"></polyline>
          </svg>
        </div>
        <span style={{ fontSize: '11px', fontWeight: 500, padding: '2px 6px', backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: '4px', color: '#94a3b8' }}>
          脚本
        </span>
      </div>

      <h3 style={{ fontWeight: 600, fontSize: '16px', margin: 0, marginBottom: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {String(title)}
      </h3>

      {content.code && (
        <div style={{
          padding: '12px',
          backgroundColor: 'rgba(0, 0, 0, 0.3)',
          borderRadius: '8px',
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#94a3b8',
          maxHeight: '120px',
          overflow: 'hidden',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-all',
        }}>
          {content.code}
        </div>
      )}

      <div style={{ display: 'flex', gap: '16px', marginTop: '12px' }}>
        {content.language && (
          <div>
            <span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>语言</span>
            <span style={{ fontSize: '13px', color: '#94a3b8' }}>{content.language}</span>
          </div>
        )}
        {content.lines && (
          <div>
            <span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>行数</span>
            <span style={{ fontSize: '13px', color: '#94a3b8' }}>{content.lines}</span>
          </div>
        )}
      </div>

      <MagneticHandle type="source" position="right" nodeId={id} isSelected={selected || false} isActive={rightHandleActive} isSnapped={rightHandleSnapped} snapPosition={rightHandleSnapped ? mousePosition : undefined} />
    </div>
  )
})

ScriptNode.displayName = 'ScriptNode'

export default ScriptNode
