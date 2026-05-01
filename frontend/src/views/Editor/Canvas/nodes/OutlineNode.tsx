import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'

const OutlineNode = memo(({ data, selected }: NodeProps) => {
  const title = data?.title || '未命名大纲'
  const summary = (data?.content as { summary?: string })?.summary

  return (
    <div
      style={{
        padding: '12px 16px',
        borderRadius: '8px',
        border: selected ? '2px solid #3b82f6' : '2px solid #475569',
        backgroundColor: '#1e293b',
        color: 'white',
        minWidth: '300px',
        maxWidth: '400px',
        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
      }}
    >
      <Handle type="target" position={Position.Top} />

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
        <span style={{ fontSize: '12px', fontWeight: 500, padding: '2px 8px', backgroundColor: '#475569', borderRadius: '4px' }}>
          大纲
        </span>
      </div>

      <h3 style={{ fontWeight: 600, fontSize: '18px', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {String(title)}
      </h3>

      {summary && (
        <p style={{ fontSize: '14px', color: '#94a3b8', marginTop: '4px', marginBottom: 0 }}>
          {summary}
        </p>
      )}

      <Handle type="source" position={Position.Bottom} />
    </div>
  )
})

OutlineNode.displayName = 'OutlineNode'

export default OutlineNode
