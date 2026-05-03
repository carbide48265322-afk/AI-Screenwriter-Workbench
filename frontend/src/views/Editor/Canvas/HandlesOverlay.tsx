import { memo, useRef, useEffect } from 'react'
import type { HandleInfo } from './hooks/useMagnetSnap';

interface HandleOverlayProps {
  handleInfo: HandleInfo | null
  isSnapped: boolean
  snapPosition?: { x: number; y: number }
}

const HandleOverlay = memo(({
  handleInfo,
  isSnapped,
  snapPosition,
}: HandleOverlayProps) => {
  const handleRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!handleRef.current) return;
    
    if (isSnapped && snapPosition) {
      handleRef.current.style.position = 'fixed';
      handleRef.current.style.left = `${snapPosition.x - 70}px`;
      handleRef.current.style.top = `${snapPosition.y - 70}px`;
      handleRef.current.style.transform = 'none';
      handleRef.current.style.zIndex = '1000';
      handleRef.current.style.opacity = '1';
    } else {
      handleRef.current.style.position = 'absolute';
      handleRef.current.style.zIndex = '10';
      handleRef.current.style.opacity = '0';
    }
  }, [isSnapped, snapPosition]);

  if (!handleInfo) return null;

  const positionStyle = handleInfo.position === 'left' 
    ? { left: `${handleInfo.screenX - 70}px`, top: `${handleInfo.screenY - 70}px` }
    : { left: `${handleInfo.screenX - 70}px`, top: `${handleInfo.screenY - 70}px` };

  return (
    <div
      ref={handleRef}
      id={`handle-${handleInfo.nodeId}-${handleInfo.type}-${handleInfo.position}`}
      data-node-id={handleInfo.nodeId}
      data-handle-type={handleInfo.type}
      data-handle-position={handleInfo.position}
      style={{
        position: 'absolute',
        left: positionStyle.left,
        top: positionStyle.top,
        width: '140px',
        height: '140px',
        cursor: isSnapped ? 'grabbing' : 'crosshair',
        zIndex: isSnapped ? 1000 : 10,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'auto',
        transition: 'opacity 0.2s ease',
        opacity: 0,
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
          stroke="#64718b"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="5"
          y1="10"
          x2="15"
          y2="10"
          stroke="#64718b"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
})

HandleOverlay.displayName = 'HandleOverlay'

export default HandleOverlay
