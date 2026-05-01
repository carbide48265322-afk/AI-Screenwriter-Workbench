import React, { useState } from 'react';
import { useCanvasStore } from '../../../store/canvasStore';
import { generateId } from '../../../lib/utils';

interface ResourcePoolSectionProps {
  onClose: () => void;
}

export const ResourcePoolSection: React.FC<ResourcePoolSectionProps> = (_onClose) => {
  const [searchTerm, setSearchTerm] = useState('');
  const { nodes, viewport, addNode } = useCanvasStore();

  const characters = nodes.filter((n) => n.data.type === 'character');
  const scenes = nodes.filter((n) => n.data.type === 'scene');

  const filteredCharacters = characters.filter(
    (n) => n.data.title.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const filteredScenes = scenes.filter(
    (n) => n.data.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleInsertNode = (sourceNode: typeof nodes[0]) => {
    const newNodeId = generateId();
    const newNode = {
      ...sourceNode,
      id: newNodeId,
      position: {
        x: -viewport.x + 200 + Math.random() * 100,
        y: -viewport.y + 200 + Math.random() * 100,
      },
      data: {
        ...sourceNode.data,
        id: newNodeId,
        title: `${sourceNode.data.title} (副本)`,
      },
    };
    addNode(newNode);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        padding: '20px',
        width: '300px',
        maxHeight: '500px',
        overflowY: 'auto',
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
        资源池
      </div>

      <div style={{
        fontSize: '12px',
        color: 'rgba(255, 255, 255, 0.5)',
        marginBottom: '8px',
      }}>
        点击资源可插入到画布
      </div>

      <input
        type="text"
        placeholder="搜索资源..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{
          padding: '10px 12px',
          borderRadius: '8px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          color: '#ffffff',
          fontSize: '14px',
          outline: 'none',
        }}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <div
            style={{
              fontSize: '14px',
              fontWeight: '500',
              color: 'rgba(255, 255, 255, 0.8)',
              marginBottom: '8px',
            }}
          >
            人物 ({filteredCharacters.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {filteredCharacters.length > 0 ? (
              filteredCharacters.map((node) => (
                <div
                  key={node.id}
                  style={{
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(139, 92, 246, 0.2)',
                    border: '1px solid rgba(139, 92, 246, 0.3)',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                  onClick={() => handleInsertNode(node)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(139, 92, 246, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(139, 92, 246, 0.2)';
                  }}
                >
                  <div style={{ color: '#ffffff', fontSize: '14px', fontWeight: '500' }}>
                    {node.data.title}
                  </div>
                  <div style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '12px' }}>
                    {(node.data.content as { role?: string })?.role || '角色'}
                  </div>
                  <div style={{ 
                    color: 'rgba(255, 255, 255, 0.4)', 
                    fontSize: '11px', 
                    marginTop: '4px' 
                  }}>
                    点击插入 →
                  </div>
                </div>
              ))
            ) : (
              <div
                style={{
                  padding: '12px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  color: 'rgba(255, 255, 255, 0.5)',
                  fontSize: '13px',
                  textAlign: 'center',
                }}
              >
                暂无人物
              </div>
            )}
          </div>
        </div>

        <div>
          <div
            style={{
              fontSize: '14px',
              fontWeight: '500',
              color: 'rgba(255, 255, 255, 0.8)',
              marginBottom: '8px',
            }}
          >
            场景 ({filteredScenes.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {filteredScenes.length > 0 ? (
              filteredScenes.map((node) => (
                <div
                  key={node.id}
                  style={{
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(34, 197, 94, 0.2)',
                    border: '1px solid rgba(34, 197, 94, 0.3)',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                  onClick={() => handleInsertNode(node)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.2)';
                  }}
                >
                  <div style={{ color: '#ffffff', fontSize: '14px', fontWeight: '500' }}>
                    {node.data.title}
                  </div>
                  <div style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '12px' }}>
                    {(node.data.content as { type?: string })?.type === 'interior' ? '内景' : '外景'}
                  </div>
                  <div style={{ 
                    color: 'rgba(255, 255, 255, 0.4)', 
                    fontSize: '11px', 
                    marginTop: '4px' 
                  }}>
                    点击插入 →
                  </div>
                </div>
              ))
            ) : (
              <div
                style={{
                  padding: '12px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  color: 'rgba(255, 255, 255, 0.5)',
                  fontSize: '13px',
                  textAlign: 'center',
                }}
              >
                暂无场景
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
