import { memo, useRef, useEffect } from 'react'
import type { HandleInfo } from './hooks/useMagnetSnap';

interface MagneticHandleProps {
  type: 'target' | 'source'
  position: 'left' | 'right' | 'top' | 'bottom'
  nodeId: string
  isSelected: boolean
  isActive?: boolean
  isSnapped?: boolean
  snapPosition?: { x: number; y: number }
  onStartDrag?: (handle: HandleInfo) => void
}

const MagneticHandle = memo(({
  type,
  position,
  nodeId,
  isSelected,
  isActive = false,
  isSnapped = false,
  snapPosition,
  onStartDrag,
}: MagneticHandleProps) => {
  const handleRef = useRef<HTMLDivElement>(null)

  const getPositionStyle = () => {
    const baseStyle = {
      position: 'absolute' as const,
      width: '140px',
      height: '140px',
      cursor: 'crosshair',
      zIndex: 10,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      pointerEvents: 'auto' as const,
    }

    switch (position) {
      case 'left':
        return {
          ...baseStyle,
          left: '-84px',
          top: '50%',
          transform: 'translateY(-50%)',
        }
      case 'right':
        return {
          ...baseStyle,
          right: '-84px',
          top: '50%',
          transform: 'translateY(-50%)',
        }
      default:
        return baseStyle
    }
  }

  useEffect(() => {
    if (!handleRef.current) return;
    
    if (isSnapped && snapPosition) {
      handleRef.current.style.position = 'fixed';
      handleRef.current.style.left = `${snapPosition.x - 70}px`;
      handleRef.current.style.top = `${snapPosition.y - 70}px`;
      handleRef.current.style.transform = 'none';
      handleRef.current.style.zIndex = '1000';
    } else {
      handleRef.current.style.position = 'absolute';
      handleRef.current.style.zIndex = '10';
      handleRef.current.style.left = '';
      handleRef.current.style.top = '';
    }
  }, [isSnapped, snapPosition]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    
    if (!isActive && !isSnapped && !isSelected) return;
    
    const handleInfo: HandleInfo = {
      nodeId,
      handleId: `${nodeId}-${position}`,
      type,
      position,
      screenX: e.clientX,
      screenY: e.clientY,
    };
    
    onStartDrag?.(handleInfo);
  };

  const getDisplayStyle = () => {
    const baseStyle = {
      width: '140px',
      height: '140px',
      cursor: isSnapped ? 'grabbing' : 'crosshair',
      zIndex: isSnapped ? 1000 : 10,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      pointerEvents: 'auto' as const,
    };

    if (isSnapped) {
      return baseStyle;
    }

    const positionStyle = getPositionStyle();
    return { ...baseStyle, ...positionStyle };
  };

  return (
    <div
      ref={handleRef}
      onMouseDown={handleMouseDown}
      id={`handle-${nodeId}-${type}-${position}`}
      data-node-id={nodeId}
      data-handle-type={type}
      data-handle-position={position}
      style={getDisplayStyle()}
    >
      <div
        style={{
          opacity: isSelected || isActive || isSnapped ? 1 : 0,
          transition: isSnapped ? 'none' : 'opacity 0.2s ease',
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle
            cx="10"
            cy="10"
            r="8"
            stroke="#64748b"
            strokeWidth="2"
            fill="transparent"
          />
          <line
            x1="10"
            y1="5"
            x2="10"
            y2="15"
            stroke="#64748b"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="5"
            y1="10"
            x2="15"
            y2="10"
            stroke="#64748b"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  )
})

MagneticHandle.displayName = 'MagneticHandle'

export default MagneticHandle
