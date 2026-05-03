import React, { useState, useEffect, useCallback, useRef, JSX } from 'react';
import { useCanvasStore } from '../../../store/canvasStore';
import { useViewport, useReactFlow } from '@xyflow/react';

const MagnetIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
  </svg>
);

const MapIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"></polygon>
    <line x1="8" y1="2" x2="8" y2="18"></line>
    <line x1="16" y1="6" x2="16" y2="22"></line>
  </svg>
);

export const BottomToolbar: React.FC = () => {
  const viewport = useViewport();
  const { zoomIn, zoomOut, setViewport } = useReactFlow();
  const { isSnapEnabled, setIsSnapEnabled, isMiniMapVisible, setIsMiniMapVisible } = useCanvasStore();
  const [localZoom, setLocalZoom] = useState<number>(Math.round(viewport.zoom * 100));
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const sliderRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isDragging) {
      setLocalZoom(Math.round(viewport.zoom * 100));
    }
  }, [viewport.zoom, isDragging]);

  const handleScaleChange = useCallback((value: number) => {
    const clampedValue = Math.max(20, Math.min(150, value));
    setLocalZoom(clampedValue);
  }, []);

  const handleScaleChangeComplete = useCallback((value: number) => {
    const clampedValue = Math.max(20, Math.min(150, value));
    const newZoom = clampedValue / 100;
    setViewport({ ...viewport, zoom: newZoom });
    setIsDragging(false);
  }, [viewport, setViewport]);

  const percentage = Math.min(100, Math.max(0, ((localZoom - 20) / (150 - 20)) * 100));

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        left: '24px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '8px 16px',
        backgroundColor: 'rgba(30, 30, 30, 0.9)',
        borderRadius: '24px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
      }}
    >
      <button
        onClick={() => setIsSnapEnabled(!isSnapEnabled)}
        style={{
          width: '36px',
          height: '36px',
          borderRadius: '10px',
          border: 'none',
          backgroundColor: isSnapEnabled ? 'rgba(59, 130, 246, 0.3)' : 'transparent',
          color: isSnapEnabled ? '#60a5fa' : 'rgba(255, 255, 255, 0.7)',
          cursor: 'pointer',
          transition: 'all 0.2s',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = isSnapEnabled ? 'rgba(59, 130, 246, 0.4)' : 'rgba(255, 255, 255, 0.1)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = isSnapEnabled ? 'rgba(59, 130, 246, 0.3)' : 'transparent';
        }}
        title="自动吸附"
      >
        <MagnetIcon />
      </button>

      <button
        onClick={() => setIsMiniMapVisible(!isMiniMapVisible)}
        style={{
          width: '36px',
          height: '36px',
          borderRadius: '10px',
          border: 'none',
          backgroundColor: isMiniMapVisible ? 'rgba(59, 130, 246, 0.3)' : 'transparent',
          color: isMiniMapVisible ? '#60a5fa' : 'rgba(255, 255, 255, 0.7)',
          cursor: 'pointer',
          transition: 'all 0.2s',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = isMiniMapVisible ? 'rgba(59, 130, 246, 0.4)' : 'rgba(255, 255, 255, 0.1)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = isMiniMapVisible ? 'rgba(59, 130, 246, 0.3)' : 'transparent';
        }}
        title={isMiniMapVisible ? '隐藏小地图' : '显示小地图'}
      >
        <MapIcon />
      </button>

      <div
        style={{
          width: '1px',
          height: '24px',
          backgroundColor: 'rgba(255, 255, 255, 0.2)',
        }}
      />

      <button
        onClick={() => zoomOut({ duration: 100 })}
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '8px',
          border: 'none',
          backgroundColor: 'transparent',
          color: 'rgba(255, 255, 255, 0.8)',
          fontSize: '18px',
          cursor: 'pointer',
          transition: 'all 0.2s',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = 'transparent';
        }}
        title="缩小"
      >
        -
      </button>

      <div
        style={{
          width: '150px',
          height: '32px',
          borderRadius: '8px',
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 8px 0 16px',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '70px',
            height: '4px',
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            borderRadius: '2px',
            cursor: 'pointer',
          }}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const newValue = Math.round(20 + (x / rect.width) * (150 - 20));
            const clampedValue = Math.max(20, Math.min(150, newValue));
            handleScaleChange(clampedValue);
            handleScaleChangeComplete(clampedValue);
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: '0',
              top: '0',
              height: '100%',
              width: `${percentage}%`,
              backgroundColor: '#3b82f6',
              borderRadius: '2px',
            }}
          />
          <input
            ref={sliderRef}
            type="range"
            min="20"
            max="150"
            value={localZoom}
            onChange={(e) => handleScaleChange(Number(e.target.value))}
            onMouseDown={() => setIsDragging(true)}
            onMouseUp={(e) => handleScaleChangeComplete(Number(e.currentTarget.value))}
            onMouseLeave={(e) => {
              if (isDragging) {
                handleScaleChangeComplete(Number(e.currentTarget.value));
              }
            }}
            onTouchStart={() => setIsDragging(true)}
            onTouchEnd={(e) => {
              const input = e.target as HTMLInputElement;
              handleScaleChangeComplete(Number(input.value));
            }}
            style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              opacity: '0',
              cursor: 'pointer',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: `calc(${percentage}% - 6px)`,
              top: '50%',
              transform: 'translateY(-50%)',
              width: '12px',
              height: '12px',
              backgroundColor: '#3b82f6',
              borderRadius: '50%',
              boxShadow: '0 2px 4px rgba(0, 0, 0, 0.3)',
              pointerEvents: 'none',
            }}
          />
        </div>
        <span
          style={{
            fontSize: '13px',
            color: '#ffffff',
            marginLeft: '16px',
            fontWeight: '500',
            minWidth: '45px',
            textAlign: 'left',
          }}
        >
          {localZoom}%
        </span>
      </div>

      <button
        onClick={() => zoomIn({ duration: 100 })}
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '8px',
          border: 'none',
          backgroundColor: 'transparent',
          color: 'rgba(255, 255, 255, 0.8)',
          fontSize: '18px',
          cursor: 'pointer',
          transition: 'all 0.2s',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = 'transparent';
        }}
        title="放大"
      >
        +
      </button>
    </div>
  );
};
