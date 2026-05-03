import React from 'react';

type PanelType = 'addNode' | 'resources' | 'help' | null;

interface FloatingToolbarProps {
  activePanel: PanelType;
  onPanelChange: (panel: PanelType) => void;
}

const PlusIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="12" y1="5" x2="12" y2="19"></line>
    <line x1="5" y1="12" x2="19" y2="12"></line>
  </svg>
);

const UserIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
    <circle cx="12" cy="7" r="4"></circle>
  </svg>
);

const ClockIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10"></circle>
    <polyline points="12 6 12 12 16 14"></polyline>
  </svg>
);

const HelpIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10"></circle>
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
    <line x1="12" y1="17" x2="12.01" y2="17"></line>
  </svg>
);

const HeadphonesIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 18v-6a9 9 0 0 1 18 0v6"></path>
    <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path>
  </svg>
);

export const FloatingToolbar: React.FC<FloatingToolbarProps> = ({
  activePanel,
  onPanelChange,
}) => {
  const tools = [
    { id: 'resources' as PanelType, icon: <UserIcon />, label: '人物' },
    { id: 'help' as PanelType, icon: <ClockIcon />, label: '时间' },
    { id: null as PanelType, icon: <HelpIcon />, label: '帮助' },
    { id: null as PanelType, icon: <HeadphonesIcon />, label: '音频' },
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        padding: '12px',
        backgroundColor: 'rgba(30, 30, 30, 0.9)',
        borderRadius: '24px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
      }}
    >
      <button
        onClick={() => onPanelChange(activePanel === 'addNode' ? null : 'addNode')}
        style={{
          width: '48px',
          height: '48px',
          borderRadius: '16px',
          border: 'none',
          backgroundColor: 'white',
          color: '#1e1e1e',
          cursor: 'pointer',
          transition: 'all 0.2s',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '4px',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = '#f0f0f0';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = 'white';
        }}
        title="添加节点"
      >
        <PlusIcon />
      </button>

      <div
        style={{
          width: '24px',
          height: '1px',
          backgroundColor: 'rgba(255, 255, 255, 0.2)',
          margin: '8px auto',
        }}
      />

      {tools.map((tool, index) => (
        <button
          key={index}
          onClick={() => tool.id && onPanelChange(activePanel === tool.id ? null : tool.id)}
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            border: 'none',
            backgroundColor: tool.id && activePanel === tool.id ? '#3b82f6' : 'transparent',
            color: 'rgba(255, 255, 255, 0.8)',
            cursor: tool.id ? 'pointer' : 'default',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onMouseEnter={(e) => {
            if (tool.id) {
              e.currentTarget.style.backgroundColor = activePanel === tool.id ? '#2563eb' : 'rgba(255, 255, 255, 0.1)';
            }
          }}
          onMouseLeave={(e) => {
            if (tool.id) {
              e.currentTarget.style.backgroundColor = activePanel === tool.id ? '#3b82f6' : 'transparent';
            }
          }}
          title={tool.label}
        >
          {tool.icon}
        </button>
      ))}
    </div>
  );
};
