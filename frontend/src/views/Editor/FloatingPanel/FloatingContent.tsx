import React from 'react';
import { AddNodeSection } from './AddNodeSection';
import { ResourcePoolSection } from './ResourcePoolSection';
import { HelpSection } from './HelpSection';

type PanelType = 'addNode' | 'resources' | 'help' | null;

interface FloatingContentProps {
  activePanel: PanelType;
  onClose: () => void;
}

export const FloatingContent: React.FC<FloatingContentProps> = ({
  activePanel,
  onClose,
}) => {
  if (!activePanel) return null;

  const renderContent = () => {
    switch (activePanel) {
      case 'addNode':
        return <AddNodeSection onClose={onClose} />;
      case 'resources':
        return <ResourcePoolSection onClose={onClose} />;
      case 'help':
        return <HelpSection onClose={onClose} />;
      default:
        return null;
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'rgba(40, 40, 40, 0.95)',
        borderRadius: '24px',
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        overflow: 'hidden',
        border: '1px solid rgba(255, 255, 255, 0.05)',
      }}
    >
      {renderContent()}
    </div>
  );
};
