import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'

const ScriptNode = memo(({ data, selected }: NodeProps) => {
  const title = data?.title || '未命名剧本'
  const content = data?.content as { scene_heading?: string; dialogue?: string; action?: string } || {}

  return (
    <div
      style={{
        padding: '12px 16px',
        borderRadius: '8px',
        border: selected ? '2px solid #3b82f6' : '2px solid #f59e0b',
        backgroundColor: '#fffbeb',
        minWidth: '300px',
        maxWidth: '400px',
        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
      }}
    >
      <Handle type="target" position={Position.Top} />

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
        <span style={{ fontSize: '12px', fontWeight: 500, padding: '2px 8px', backgroundColor: '#f59e0b', color: 'white', borderRadius: '4px' }}>
          剧本
        </span>
      </div>

      <h3 style={{ fontWeight: 600, fontSize: '16px', margin: 0, color: '#1e293b' }}>
        {String(title)}
      </h3>

      {content.scene_heading && (
        <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px', marginBottom: 0 }}>
          {content.scene_heading}
        </p>
      )}

      <Handle type="source" position={Position.Bottom} />
    </div>
  )
})

ScriptNode.displayName = 'ScriptNode'

export default ScriptNode
