import React from 'react';
import { useCanvasStore } from '../../../store/canvasStore';
import { generateId } from '../../../lib/utils';
import type { NodeType, AIStatus } from '../../../types/node';

interface AddNodeSectionProps {
  onClose: () => void;
}

const DocumentIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
    <polyline points="14 2 14 8 20 8"></polyline>
    <line x1="16" y1="13" x2="8" y2="13"></line>
    <line x1="16" y1="17" x2="8" y2="17"></line>
  </svg>
);

const ImageIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
    <circle cx="8.5" cy="8.5" r="1.5"></circle>
    <polyline points="21 15 16 10 5 21"></polyline>
  </svg>
);

const VideoIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="23 7 16 12 23 17 23 7"></polygon>
    <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
  </svg>
);

const ScissorsIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
    <line x1="7" y1="2" x2="7" y2="22"></line>
    <line x1="17" y1="2" x2="17" y2="22"></line>
    <line x1="2" y1="12" x2="22" y2="12"></line>
    <line x1="2" y1="7" x2="7" y2="7"></line>
    <line x1="2" y1="17" x2="7" y2="17"></line>
    <line x1="17" y1="17" x2="22" y2="17"></line>
    <line x1="17" y1="7" x2="22" y2="7"></line>
  </svg>
);

const MusicIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M9 18V5l12-2v13"></path>
    <circle cx="6" cy="18" r="3"></circle>
    <circle cx="18" cy="16" r="3"></circle>
  </svg>
);

const CodeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="16 18 22 12 16 6"></polyline>
    <polyline points="8 6 2 12 8 18"></polyline>
  </svg>
);

const UploadIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
    <polyline points="17 8 12 3 7 8"></polyline>
    <line x1="12" y1="3" x2="12" y2="15"></line>
  </svg>
);

const GalleryIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
    <circle cx="8.5" cy="8.5" r="1.5"></circle>
    <polyline points="21 15 16 10 5 21"></polyline>
  </svg>
);

const nodeTypes: { type: NodeType; label: string; icon: React.ReactNode; isBeta?: boolean }[] = [
  { type: 'text', label: '文本', icon: <DocumentIcon /> },
  { type: 'image', label: '图片', icon: <ImageIcon /> },
  { type: 'video', label: '视频', icon: <VideoIcon /> },
  { type: 'video_composite', label: '视频合成', icon: <ScissorsIcon />, isBeta: true },
  { type: 'audio', label: '音频', icon: <MusicIcon /> },
  { type: 'script', label: '脚本', icon: <CodeIcon /> },
];

const resourceTypes: { label: string; icon: React.ReactNode }[] = [
  { label: '上传', icon: <UploadIcon /> },
  { label: '从图库选择', icon: <GalleryIcon /> },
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
        gap: '24px',
        padding: '24px 20px',
        width: '260px',
      }}
    >
      <div>
        <div
          style={{
            fontSize: '16px',
            fontWeight: '500',
            color: '#ffffff',
            marginBottom: '16px',
            paddingLeft: '4px',
          }}
        >
          添加节点
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {nodeTypes.map((node) => (
            <button
              key={node.type}
              onClick={() => handleAddNode(node.type)}
              style={{
                padding: '12px 16px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: 'transparent',
                color: '#ffffff',
                fontSize: '15px',
                cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {node.icon}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>{node.label}</span>
                {node.isBeta && (
                  <span
                    style={{
                      fontSize: '10px',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      backgroundColor: 'rgba(255, 255, 255, 0.15)',
                      color: 'rgba(255, 255, 255, 0.7)',
                    }}
                  >
                    Beta
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div
          style={{
            fontSize: '15px',
            fontWeight: '500',
            color: 'rgba(255, 255, 255, 0.7)',
            marginBottom: '12px',
            paddingLeft: '4px',
          }}
        >
          添加资源
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {resourceTypes.map((resource, index) => (
            <button
              key={index}
              style={{
                padding: '12px 16px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: 'transparent',
                color: '#ffffff',
                fontSize: '15px',
                cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {resource.icon}
              </div>
              <span>{resource.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
