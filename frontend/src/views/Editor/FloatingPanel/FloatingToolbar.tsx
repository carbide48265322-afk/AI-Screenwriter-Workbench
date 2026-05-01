import React from 'react';

type PanelType = 'addNode' | 'resources' | 'help' | null;

interface FloatingToolbarProps {
  activePanel: PanelType;
  onPanelChange: (panel: PanelType) => void;
}

export const FloatingToolbar: React.FC<FloatingToolbarProps> = ({
  activePanel,
  onPanelChange,
}) => {
  const tools = [
    { id: 'addNode' as PanelType, icon: '📝', label: '添加节点' },
    { id: 'resources' as PanelType, icon: '📦', label: '资源池' },
    { id: 'help' as PanelType, icon: '📖', label: '操作说明' },
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        padding: '12px',
        backgroundColor: 'rgba(30, 30, 30, 0.9)',
        borderRadius: '12px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
      }}
    >
      {tools.map((tool) => (
        <button
          key={tool.id}
          onClick={() => onPanelChange(activePanel === tool.id ? null : tool.id)}
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            border: 'none',
            backgroundColor: activePanel === tool.id ? '#3b82f6' : 'rgba(255, 255, 255, 0.1)',
            color: activePanel === tool.id ? 'white' : 'rgba(255, 255, 255, 0.7)',
            fontSize: '20px',
            cursor: 'pointer',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = activePanel === tool.id ? '#2563eb' : 'rgba(255, 255, 255, 0.2)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = activePanel === tool.id ? '#3b82f6' : 'rgba(255, 255, 255, 0.1)';
          }}
          title={tool.label}
        >
          {tool.icon}
        </button>
      ))}
    </div>
  );
};
