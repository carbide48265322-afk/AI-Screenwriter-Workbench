import { memo } from 'react'
import type { NodeProps } from '@xyflow/react'
import MagneticHandle from '../MagneticHandle'
import { useCanvasStore } from '../../../../store/canvasStore'

const AudioNode = memo(({ data, selected, id }: NodeProps) => {
  const title = data?.title || '未命名音频'
  const content = data?.content as {
    url?: string
    duration?: string
    waveform?: number[]
    sampleRate?: number
    channels?: number
  } || {}

  const activeHandle = useCanvasStore(state => state.activeHandle)
  const snappedHandle = useCanvasStore(state => state.snappedHandle)
  const mousePosition = useCanvasStore(state => state.mousePosition)

  const leftHandleActive = activeHandle?.nodeId === id && activeHandle?.position === 'left'
  const leftHandleSnapped = snappedHandle?.nodeId === id && snappedHandle?.position === 'left'
  const rightHandleActive = activeHandle?.nodeId === id && activeHandle?.position === 'right'
  const rightHandleSnapped = snappedHandle?.nodeId === id && snappedHandle?.position === 'right'

  const defaultWaveform = [0.3, 0.5, 0.8, 0.4, 0.6, 0.9, 0.3, 0.7, 0.5, 0.8, 0.4, 0.6, 0.3, 0.5, 0.7, 0.4]
  const waveform = content.waveform || defaultWaveform

  return (
    <div
      data-node-id={id}
      style={{
        position: 'relative',
        padding: '16px',
        borderRadius: '16px',
        border: selected ? '2px solid #3b82f6' : '2px solid rgba(255, 255, 255, 0.1)',
        backgroundColor: '#1e293b',
        color: 'white',
        minWidth: '320px',
        maxWidth: '400px',
        boxShadow: selected ? '0 0 20px rgba(59, 130, 246, 0.3)' : '0 4px 6px -1px rgb(0 0 0 / 0.3)',
        transition: 'all 0.2s',
        overflow: 'visible',
      }}
    >
      <MagneticHandle type="target" position="left" nodeId={id} isSelected={selected || false} isActive={leftHandleActive} isSnapped={leftHandleSnapped} snapPosition={leftHandleSnapped ? mousePosition : undefined} />

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
        <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 18V5l12-2v13"></path>
            <circle cx="6" cy="18" r="3"></circle>
            <circle cx="18" cy="16" r="3"></circle>
          </svg>
        </div>
        <span style={{ fontSize: '11px', fontWeight: 500, padding: '2px 6px', backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: '4px', color: '#94a3b8' }}>
          音频
        </span>
      </div>

      <h3 style={{ fontWeight: 600, fontSize: '16px', margin: 0, marginBottom: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {String(title)}
      </h3>

      <div style={{
        padding: '16px',
        backgroundColor: 'rgba(0, 0, 0, 0.2)',
        borderRadius: '8px',
        marginBottom: '12px',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '3px',
          height: '40px',
        }}>
          {waveform.map((height, index) => (
            <div
              key={index}
              style={{
                flex: 1,
                height: `${height * 100}%`,
                backgroundColor: '#3b82f6',
                borderRadius: '2px',
                minHeight: '4px',
              }}
            />
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
          <span style={{ fontSize: '12px', color: '#64748b' }}>0:00</span>
          <span style={{ fontSize: '12px', color: '#64748b' }}>{content.duration || '0:00'}</span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '16px' }}>
        {content.sampleRate && (
          <div>
            <span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>采样率</span>
            <span style={{ fontSize: '13px', color: '#94a3b8' }}>{content.sampleRate} Hz</span>
          </div>
        )}
        {content.channels && (
          <div>
            <span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>声道</span>
            <span style={{ fontSize: '13px', color: '#94a3b8' }}>{content.channels === 2 ? '立体声' : '单声道'}</span>
          </div>
        )}
      </div>

      <MagneticHandle type="source" position="right" nodeId={id} isSelected={selected || false} isActive={rightHandleActive} isSnapped={rightHandleSnapped} snapPosition={rightHandleSnapped ? mousePosition : undefined} />
    </div>
  )
})

AudioNode.displayName = 'AudioNode'

export default AudioNode
