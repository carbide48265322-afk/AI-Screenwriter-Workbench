import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'

const ShotNode = memo(({ data, selected }: NodeProps) => {
  const title = data?.title || '未命名镜头'
  const content = data?.content as { shot_number?: number; description?: string; camera_angle?: string; duration?: number } || {}

  return (
    <div
      style={{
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
      <Handle type="target" position={Position.Top} />

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
        <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="23 7 16 12 23 17 23 7"></polygon>
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
          </svg>
        </div>
        <div>
          <span style={{ fontSize: '11px', fontWeight: 500, padding: '2px 6px', backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: '4px', color: '#94a3b8' }}>
            #{content.shot_number || '?'}
          </span>
        </div>
      </div>

      <h3 style={{ fontWeight: 600, fontSize: '16px', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {String(title)}
      </h3>

      {content.description && (
        <p style={{ fontSize: '13px', color: '#94a3b8', marginTop: '8px', marginBottom: 0 }}>
          {content.description}
        </p>
      )}

      <Handle type="source" position={Position.Bottom} />
    </div>
  )
})

ShotNode.displayName = 'ShotNode'

export default ShotNode
