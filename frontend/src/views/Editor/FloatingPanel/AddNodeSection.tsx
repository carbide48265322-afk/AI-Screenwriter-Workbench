import React from 'react';
import { useCanvasStore } from '../../../store/canvasStore';
import { generateId } from '../../../lib/utils';
import type { NodeType, AIStatus } from '../../../types/node';

interface AddNodeSectionProps {
  onClose: () => void;
}

const nodeTypes: { type: NodeType; label: string; icon: string }[] = [
  { type: 'outline', label: '大纲', icon: '📋' },
  { type: 'act', label: '分幕', icon: '🎬' },
  { type: 'episode', label: '分集', icon: '📺' },
  { type: 'script', label: '剧本', icon: '📝' },
  { type: 'shot', label: '分镜', icon: '📷' },
  { type: 'character', label: '人物', icon: '👤' },
  { type: 'scene', label: '场景', icon: '🌍' },
];

export const AddNodeSection: React.FC<AddNodeSectionProps> = ({ onClose }) => {
  const addNode = useCanvasStore((state) => state.addNode);

  const handleAddNode = (type: NodeType) => {
    const now = new Date().toISOString();
    const newNode = {
      id: generateId(),
      type,
      position: { x: 200, y: 200 },
      data: {
        id: generateId(),
        project_id: 'demo',
        parent_id: null,
        type,
        title: `新${nodeTypes.find((n) => n.type === type)?.label}`,
        sort_order: 0,
        content: {},
        meta: {},
        version: 1,
        ai_status: 'none' as AIStatus,
        created_at: now,
        updated_at: now,
      },
    };
    addNode(newNode);
    onClose();
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        padding: '20px',
        width: '280px',
      }}
    >
      <div
        style={{
          fontSize: '16px',
          fontWeight: '600',
          color: '#ffffff',
          marginBottom: '8px',
        }}
      >
        添加节点
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '12px',
        }}
      >
        {nodeTypes.map((node) => (
          <button
            key={node.type}
            onClick={() => handleAddNode(node.type)}
            style={{
              padding: '12px',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              color: '#ffffff',
              fontSize: '14px',
              cursor: 'pointer',
              transition: 'all 0.2s',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(59, 130, 246, 0.3)';
              e.currentTarget.style.borderColor = '#3b82f6';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            }}
          >
            <span style={{ fontSize: '24px' }}>{node.icon}</span>
            <span>{node.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
