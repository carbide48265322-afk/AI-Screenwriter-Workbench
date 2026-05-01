import React from 'react';

interface HelpSectionProps {
  onClose: () => void;
}

const shortcuts = [
  { keys: ['Ctrl', 'Z'], action: '撤销' },
  { keys: ['Ctrl', 'Y'], action: '重做' },
  { keys: ['Ctrl', 'S'], action: '保存' },
  { keys: ['Ctrl', '+'], action: '放大' },
  { keys: ['Ctrl', '-'], action: '缩小' },
  { keys: ['Delete'], action: '删除选中节点' },
];

const guides = [
  {
    title: '创建节点',
    description: '点击左侧图标栏的"添加节点"按钮，选择要创建的节点类型',
  },
  {
    title: '连接节点',
    description: '从一个节点的输出端口拖拽到另一个节点的输入端口',
  },
  {
    title: '编辑节点',
    description: '点击节点选中，在节点下方的对话面板中进行编辑',
  },
  {
    title: '删除节点',
    description: '选中节点后按 Delete 键或使用上下文菜单',
  },
];

export const HelpSection: React.FC<HelpSectionProps> = (_onClose) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        padding: '20px',
        width: '320px',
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
        操作说明
      </div>

      <div>
        <div
          style={{
            fontSize: '14px',
            fontWeight: '500',
            color: 'rgba(255, 255, 255, 0.8)',
            marginBottom: '12px',
          }}
        >
          快捷键
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {shortcuts.map((shortcut, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 12px',
                borderRadius: '6px',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
              }}
            >
              <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '13px' }}>
                {shortcut.action}
              </div>
              <div style={{ display: 'flex', gap: '4px' }}>
                {shortcut.keys.map((key, i) => (
                  <span
                    key={i}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '4px',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      color: '#ffffff',
                      fontSize: '12px',
                      fontFamily: 'monospace',
                    }}
                  >
                    {key}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div
          style={{
            fontSize: '14px',
            fontWeight: '500',
            color: 'rgba(255, 255, 255, 0.8)',
            marginBottom: '12px',
          }}
        >
          使用指南
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {guides.map((guide, index) => (
            <div
              key={index}
              style={{
                padding: '12px',
                borderRadius: '6px',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                borderLeft: '3px solid #3b82f6',
              }}
            >
              <div
                style={{
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: '500',
                  marginBottom: '4px',
                }}
              >
                {guide.title}
              </div>
              <div style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '13px' }}>
                {guide.description}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
