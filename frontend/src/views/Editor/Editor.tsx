import React, { useEffect } from 'react';
import CanvasContainer from './Canvas/CanvasContainer';
import Toolbar from './Toolbar/Toolbar';
import { FloatingPanel } from './FloatingPanel';
import { useUndoRedo } from '../../hooks/useUndoRedo';
import { api } from '../../services/api';
import { useCanvasStore } from '../../store/canvasStore';
import { Button } from '../../components/Button';
import { useProjectStore } from '../../store/projectStore';

interface EditorProps {
  projectId: string;
  onBack: () => void;
}

const Editor: React.FC<EditorProps> = ({ projectId, onBack }) => {
  const { undo, redo, canUndo, canRedo } = useUndoRedo()
  const { currentProject } = useProjectStore()
  const { nodes, edges, viewport, setCanvasData } = useCanvasStore()

  // Load canvas data from backend
  useEffect(() => {
    const loadCanvas = async () => {
      try {
        const data = await api.get<any>(`/projects/${projectId}/canvas`)
        if (data) {
          setCanvasData({
            nodes: data.nodes || [],
            edges: data.edges || [],
            viewport: data.viewport || { x: 0, y: 0, zoom: 0.5 },
          })
        }
      } catch (error) {
        console.error('Failed to load canvas:', error)
      }
    }
    loadCanvas()
  }, [projectId, setCanvasData])

  // Auto save canvas data
  useEffect(() => {
    const saveCanvas = async () => {
      try {
        await api.put(`/projects/${projectId}/canvas`, {
          nodes,
          edges,
          viewport,
        })
      } catch (error) {
        console.error('Failed to save canvas:', error)
      }
    }

    const timeoutId = setTimeout(saveCanvas, 2000)

    return () => clearTimeout(timeoutId)
  }, [nodes, edges, viewport, projectId])

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      <div className="flex items-center gap-4 px-4 py-2 border-b border-slate-700 bg-slate-800">
        <Button variant="ghost" onClick={onBack}>
          ← 返回
        </Button>
        <div className="flex-1">
          <h1 className="text-lg font-semibold text-white">{currentProject?.name}</h1>
        </div>
      </div>
      <Toolbar undo={undo} redo={redo} canUndo={canUndo} canRedo={canRedo} />

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 relative">
          <CanvasContainer />
        </div>
      </div>

      <FloatingPanel />
    </div>
  );
};

export default Editor;
