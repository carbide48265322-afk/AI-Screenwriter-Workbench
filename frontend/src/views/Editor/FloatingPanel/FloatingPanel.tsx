import React, { useState, useCallback } from 'react';
import { FloatingToolbar } from './FloatingToolbar';
import { FloatingContent } from './FloatingContent';

type PanelType = 'addNode' | 'resources' | 'help' | null;

export const FloatingPanel: React.FC = () => {
  const [activePanel, setActivePanel] = useState<PanelType>(null);

  const handlePanelChange = useCallback((panel: PanelType) => {
    setActivePanel(panel);
  }, []);

  const handleClose = useCallback(() => {
    setActivePanel(null);
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        left: '20px',
        top: '50%',
        transform: 'translateY(-50%)',
        zIndex: 1000,
        display: 'flex',
        gap: '12px',
        alignItems: 'flex-start',
      }}
    >
      <FloatingToolbar
        activePanel={activePanel}
        onPanelChange={handlePanelChange}
      />
      <FloatingContent activePanel={activePanel} onClose={handleClose} />
    </div>
  );
};
