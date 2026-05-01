import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'

interface CharacterContent {
  name?: string
  role?: string
  age?: number
}

const CharacterNode = memo(({ data, selected }: NodeProps) => {
  const content = (data?.content as CharacterContent) || {}
  const name = content.name || data?.title || '未命名人物'

  const getRoleStyles = () => {
    switch (content.role) {
      case '主角':
        return { borderColor: '#fb7185', bgColor: '#fff1f2' }
      case '配角':
        return { borderColor: '#60a5fa', bgColor: '#eff6ff' }
      case '反派':
        return { borderColor: '#4b5563', bgColor: '#f3f4f6' }
      case '龙套':
        return { borderColor: '#d1d5db', bgColor: '#f9fafb' }
      default:
        return { borderColor: '#a78bfa', bgColor: '#f5f3ff' }
    }
  }

  const { borderColor, bgColor } = getRoleStyles()

  return (
    <div
      style={{
        padding: '8px 12px',
        borderRadius: '8px',
        border: selected ? '2px solid #3b82f6' : `2px solid ${borderColor}`,
        backgroundColor: bgColor,
        minWidth: '280px',
        maxWidth: '350px',
        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
      }}
    >
      <Handle type="target" position={Position.Top} />

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          background: 'linear-gradient(to bottom right, #a78bfa, #8b5cf6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 700,
          fontSize: '14px',
        }}>
          {String(name).charAt(0)}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h4 style={{ fontWeight: 600, fontSize: '14px', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {String(name)}
          </h4>
          {content.role && (
            <span style={{ fontSize: '12px', color: '#6b7280' }}>{content.role}</span>
          )}
        </div>
      </div>

      {content.age && (
        <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px', marginBottom: 0 }}>
          {content.age}岁
        </p>
      )}

      <Handle type="source" position={Position.Bottom} />
    </div>
  )
})

CharacterNode.displayName = 'CharacterNode'

export default CharacterNode
