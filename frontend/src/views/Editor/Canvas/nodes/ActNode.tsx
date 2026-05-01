import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'

const ActNode = memo(({ data, selected }: NodeProps) => {
  const title = data?.title || '未命名分幕'
  const content = data?.content as { act_number?: number; summary?: string } || {}

  return (
    <div
      style={{
        padding: '12px 16px',
        borderRadius: '8px',
        border: selected ? '2px solid #3b82f6' : '2px solid #6366f1',
        backgroundColor: '#eef2ff',
        minWidth: '300px',
        maxWidth: '380px',
        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
      }}
    >
      <Handle type="target" position={Position.Top} />

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
        <span style={{ fontSize: '12px', fontWeight: 500, padding: '2px 8px', backgroundColor: '#6366f1', color: 'white', borderRadius: '4px' }}>
          第{content.act_number || '?'}幕
        </span>
      </div>

      <h3 style={{ fontWeight: 600, fontSize: '16px', margin: 0, color: '#1e293b' }}>
        {String(title)}
      </h3>

      <Handle type="source" position={Position.Bottom} />
    </div>
  )
})

ActNode.displayName = 'ActNode'

export default ActNode
