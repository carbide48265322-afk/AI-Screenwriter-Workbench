import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'

const ShotNode = memo(({ data, selected }: NodeProps) => {
  const title = data?.title || '未命名镜头'
  const content = data?.content as { shot_number?: number; description?: string; camera_angle?: string; duration?: number } || {}

  return (
    <div
      style={{
        padding: '12px 16px',
        borderRadius: '8px',
        border: selected ? '2px solid #3b82f6' : '2px solid #14b8a6',
        backgroundColor: '#f0fdfa',
        minWidth: '300px',
        maxWidth: '380px',
        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
      }}
    >
      <Handle type="target" position={Position.Top} />

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
        <span style={{ fontSize: '12px', fontWeight: 500, padding: '2px 8px', backgroundColor: '#14b8a6', color: 'white', borderRadius: '4px' }}>
          #{content.shot_number || '?'}
        </span>
      </div>

      <h3 style={{ fontWeight: 600, fontSize: '14px', margin: 0, color: '#1e293b' }}>
        {String(title)}
      </h3>

      {content.description && (
        <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px', marginBottom: 0 }}>
          {content.description}
        </p>
      )}

      <Handle type="source" position={Position.Bottom} />
    </div>
  )
})

ShotNode.displayName = 'ShotNode'

export default ShotNode
