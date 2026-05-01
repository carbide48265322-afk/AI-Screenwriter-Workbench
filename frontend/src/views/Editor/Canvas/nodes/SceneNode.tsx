import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'

const SceneNode = memo(({ data, selected }: NodeProps) => {
  const content = data?.content as { name?: string; type?: string; description?: string } || {}
  const sceneName = content.name || data?.title || '未命名场景'

  return (
    <div
      style={{
        padding: '12px 16px',
        borderRadius: '8px',
        border: selected ? '2px solid #3b82f6' : '2px solid #22c55e',
        backgroundColor: content.type === 'interior' ? '#f0fdf4' : '#f0f9ff',
        minWidth: '300px',
        maxWidth: '380px',
        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
      }}
    >
      <Handle type="target" position={Position.Top} />

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
        <span style={{ fontSize: '16px' }}>
          {content.type === 'interior' ? '🏠' : '🌳'}
        </span>
        <span style={{ fontSize: '12px', fontWeight: 500, padding: '2px 8px', backgroundColor: '#22c55e', color: 'white', borderRadius: '4px' }}>
          {content.type === 'interior' ? '内景' : '外景'}
        </span>
      </div>

      <h3 style={{ fontWeight: 600, fontSize: '14px', margin: 0, color: '#1e293b' }}>
        {String(sceneName)}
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

SceneNode.displayName = 'SceneNode'

export default SceneNode
