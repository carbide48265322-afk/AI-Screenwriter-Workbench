import { useState } from 'react';
import type { Node as AppNode } from '../../../types/node';

interface NodeChatPanelProps {
  node: AppNode;
}

export function NodeChatPanel({ node }: NodeChatPanelProps) {
  const [message, setMessage] = useState('');

  const handleSend = () => {
    if (!message.trim()) return;
    console.log('发送消息:', message, '节点ID:', node.id);
    setMessage('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: '100%',
        left: '50%',
        transform: 'translateX(-50%)',
        marginTop: '12px',
        minWidth: '300px',
        maxWidth: '400px',
        backgroundColor: 'white',
        borderRadius: '12px',
        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15)',
        padding: '16px',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '-8px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 0,
          height: 0,
          borderLeft: '8px solid transparent',
          borderRight: '8px solid transparent',
          borderBottom: '8px solid white',
        }}
      />
      
      <div style={{ marginBottom: '12px' }}>
        <div style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
          {node.title}
        </div>
        <div style={{ fontSize: '12px', color: '#9ca3af' }}>
          与 AI 对话
        </div>
      </div>

      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="输入消息与 AI 对话..."
        style={{
          width: '100%',
          minHeight: '80px',
          padding: '10px 12px',
          borderRadius: '8px',
          border: '1px solid #e5e7eb',
          fontSize: '14px',
          resize: 'none',
          outline: 'none',
          fontFamily: 'inherit',
        }}
      />

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
        <button
          onClick={handleSend}
          disabled={!message.trim()}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            border: 'none',
            backgroundColor: message.trim() ? '#3b82f6' : '#e5e7eb',
            color: message.trim() ? 'white' : '#9ca3af',
            fontSize: '14px',
            cursor: message.trim() ? 'pointer' : 'not-allowed',
            transition: 'all 0.2s',
          }}
        >
          发送
        </button>
      </div>
    </div>
  );
}

export default NodeChatPanel;
