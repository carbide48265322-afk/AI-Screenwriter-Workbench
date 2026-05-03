import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import { produce, enablePatches, applyPatches, type Patch } from 'immer'
import type { RFNode, RFEdge, Viewport, CanvasState } from '../types/canvas'
import { generateId } from '../lib/utils'
import type { HandleInfo } from '../views/Editor/Canvas/hooks/useMagnetSnap'

enablePatches()

const demoNodes: RFNode[] = [
  {
    id: '1',
    type: 'outline',
    position: { x: 400, y: 50 },
    data: {
      id: '1',
      project_id: 'demo',
      parent_id: null,
      type: 'outline',
      title: '《都市传说》',
      sort_order: 0,
      content: { summary: '一个关于都市传说的悬疑故事' },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  {
    id: '2',
    type: 'act',
    position: { x: 150, y: 200 },
    data: {
      id: '2',
      project_id: 'demo',
      parent_id: '1',
      type: 'act',
      title: '第一幕：发现',
      sort_order: 0,
      content: { act_number: 1, summary: '主人公发现神秘线索' },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  {
    id: '3',
    type: 'act',
    position: { x: 450, y: 200 },
    data: {
      id: '3',
      project_id: 'demo',
      parent_id: '1',
      type: 'act',
      title: '第二幕：调查',
      sort_order: 1,
      content: { act_number: 2, summary: '深入调查真相' },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  {
    id: '4',
    type: 'episode',
    position: { x: 50, y: 380 },
    data: {
      id: '4',
      project_id: 'demo',
      parent_id: '2',
      type: 'episode',
      title: '第1集：神秘电话',
      sort_order: 0,
      content: { episode_number: 1, summary: '深夜接到神秘电话' },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  {
    id: '5',
    type: 'character',
    position: { x: 700, y: 50 },
    data: {
      id: '5',
      project_id: 'demo',
      parent_id: null,
      type: 'character',
      title: '林晓',
      sort_order: 0,
      content: { name: '林晓', role: '主角', age: 28 },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  {
    id: '6',
    type: 'scene',
    position: { x: 700, y: 200 },
    data: {
      id: '6',
      project_id: 'demo',
      parent_id: null,
      type: 'scene',
      title: '林晓公寓',
      sort_order: 0,
      content: { name: '林晓公寓', type: 'interior', description: '现代简约风格的一居室' },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  {
    id: '7',
    type: 'script',
    position: { x: 250, y: 380 },
    data: {
      id: '7',
      project_id: 'demo',
      parent_id: '2',
      type: 'script',
      title: '开场对话',
      sort_order: 0,
      content: {
        scene_heading: 'INT. LIN XIAO\'S APARTMENT - NIGHT',
        dialogue: '喂？你是哪位？',
        action: '林晓拿着手机，疑惑地看着屏幕'
      },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  {
    id: '8',
    type: 'shot',
    position: { x: 450, y: 380 },
    data: {
      id: '8',
      project_id: 'demo',
      parent_id: '7',
      type: 'shot',
      title: '近景 - 手机屏幕',
      sort_order: 0,
      content: {
        shot_number: 1,
        description: '手机屏幕上显示着未知号码',
        camera_angle: 'close-up',
        duration: 3
      },
      meta: {},
      version: 1,
      ai_status: 'none',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
]

const demoEdges: RFEdge[] = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e2-4', source: '2', target: '4' },
  { id: 'e2-7', source: '2', target: '7' },
  { id: 'e7-8', source: '7', target: '8' },
]

interface CanvasStore {
  nodes: RFNode[]
  edges: RFEdge[]
  viewport: Viewport
  selectedNodeId: string | null
  isLoading: boolean
  isDirty: boolean
  copiedNodeId: string | null
  contextMenu: {
    nodeId: string | null
    x: number
    y: number
  } | null
  isSnapEnabled: boolean
  isMiniMapVisible: boolean
  past: Patch[][]
  future: Patch[][]
  maxHistory: number
  canUndo: boolean
  canRedo: boolean

  activeHandle: HandleInfo | null
  snappedHandle: HandleInfo | null
  mousePosition: { x: number; y: number }

  setNodes: (nodes: RFNode[] | ((nodes: RFNode[]) => RFNode[])) => void
  setEdges: (edges: RFEdge[] | ((edges: RFEdge[]) => RFEdge[])) => void
  setViewport: (viewport: Viewport) => void
  setSelectedNodeId: (id: string | null) => void
  setIsLoading: (loading: boolean) => void
  setIsDirty: (dirty: boolean) => void
  setCopiedNodeId: (id: string | null) => void
  setCanvasData: (data: { nodes: RFNode[]; edges: RFEdge[]; viewport: Viewport }) => void
  showContextMenu: (nodeId: string | null, x: number, y: number) => void
  hideContextMenu: () => void
  setIsSnapEnabled: (enabled: boolean) => void
  setIsMiniMapVisible: (visible: boolean) => void

  setActiveHandle: (handle: HandleInfo | null) => void
  setSnappedHandle: (handle: HandleInfo | null) => void
  setMousePosition: (pos: { x: number; y: number }) => void

  addNode: (node: RFNode) => void
  updateNode: (id: string, data: Partial<RFNode['data']>) => void
  removeNode: (id: string) => void
  deleteNode: (id: string) => void
  copyNode: (id: string) => void
  pasteNode: () => void

  addEdge: (edge: RFEdge) => void
  removeEdge: (id: string) => void

  loadCanvasData: (state: CanvasState, nodeTree: unknown) => void
  getCanvasState: () => CanvasState

  reset: () => void

  pushHistory: (updater: (draft: { nodes: RFNode[]; edges: RFEdge[]; viewport: Viewport }) => void) => void
  undo: () => void
  redo: () => void
}

const initialState = {
  nodes: demoNodes,
  edges: demoEdges,
  viewport: { x: 0, y: 0, zoom: 0.5 },
  selectedNodeId: null,
  isLoading: false,
  isDirty: false,
  copiedNodeId: null,
  contextMenu: null,
  isSnapEnabled: true,
  isMiniMapVisible: true,
  past: [],
  future: [],
  maxHistory: 50,
  canUndo: false,
  canRedo: false,
  activeHandle: null,
  snappedHandle: null,
  mousePosition: { x: 0, y: 0 },
}

export const useCanvasStore = create<CanvasStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        pushHistory: (updater) => {
          const { nodes, edges, viewport, maxHistory } = get()
          
          let patches: Patch[] = []
          const nextState = produce(
            { nodes, edges, viewport },
            updater,
            (_patches, inversePatches) => {
              patches = inversePatches
            }
          )

          set((state) => {
            const newPast = [...state.past, patches]
            const trimmedPast = newPast.length > maxHistory
              ? newPast.slice(newPast.length - maxHistory)
              : newPast

            return {
              ...nextState,
              past: trimmedPast,
              future: [],
              canUndo: trimmedPast.length > 0,
              canRedo: false,
              isDirty: true,
            }
          })
        },

        undo: () => {
          const { past, nodes, edges, viewport } = get()
          if (past.length === 0) return

          const [lastPatch, ...remainingPast] = [...past].reverse()
          const inversePatches: Patch[] = lastPatch.map(patch => {
            if (patch.op === 'add') return { ...patch, op: 'remove' as const }
            if (patch.op === 'remove') return { ...patch, op: 'add' as const }
            return patch
          })

          const currentState = { nodes, edges, viewport }
          const nextState = applyPatches(currentState, lastPatch)

          set((state) => ({
            ...nextState,
            past: remainingPast.reverse(),
            future: [...state.future, inversePatches],
            canUndo: remainingPast.length > 0,
            canRedo: true,
            isDirty: true,
          }))
        },

        redo: () => {
          const { future, nodes, edges, viewport } = get()
          if (future.length === 0) return

          const [lastRedoPatch, ...remainingFuture] = [...future].reverse()
          const currentState = { nodes, edges, viewport }
          const nextState = applyPatches(currentState, lastRedoPatch)
          
          let inversePatches: Patch[] = []
          produce(
            nextState,
            () => {},
            (_patches, invPatches) => {
              inversePatches = invPatches
            }
          )

          set((state) => ({
            ...nextState,
            past: [...state.past, inversePatches],
            future: remainingFuture.reverse(),
            canUndo: true,
            canRedo: remainingFuture.length > 0,
            isDirty: true,
          }))
        },

        setNodes: (nodes) => {
          const newNodes = typeof nodes === 'function' ? nodes(get().nodes) : nodes
          get().pushHistory((draft) => { draft.nodes = newNodes })
        },

        setEdges: (edges) => {
          const newEdges = typeof edges === 'function' ? edges(get().edges) : edges
          get().pushHistory((draft) => { draft.edges = newEdges })
        },

        setViewport: (viewport) => {
          get().pushHistory((draft) => { draft.viewport = viewport })
        },

        setSelectedNodeId: (id) => set({ selectedNodeId: id }),

        setIsLoading: (isLoading) => set({ isLoading }),

        setIsDirty: (isDirty) => set({ isDirty }),

        setCopiedNodeId: (id) => set({ copiedNodeId: id }),

        setIsSnapEnabled: (enabled) => set({ isSnapEnabled: enabled }),

        setIsMiniMapVisible: (visible) => set({ isMiniMapVisible: visible }),

        setActiveHandle: (handle) => set({ activeHandle: handle }),

        setSnappedHandle: (handle) => set({ snappedHandle: handle }),

        setMousePosition: (pos) => set({ mousePosition: pos }),

        setCanvasData: (data) => {
          set({
            nodes: data.nodes,
            edges: data.edges,
            viewport: data.viewport,
            past: [],
            future: [],
            canUndo: false,
            canRedo: false,
          })
        },

        showContextMenu: (nodeId, x, y) => set({
          contextMenu: { nodeId, x, y }
        }),

        hideContextMenu: () => set({ contextMenu: null }),

        addNode: (node) => {
          get().pushHistory((draft) => { draft.nodes.push(node) })
        },

        updateNode: (id, data) => {
          get().pushHistory((draft) => {
            const nodeIndex = draft.nodes.findIndex(n => n.id === id)
            if (nodeIndex !== -1) {
              draft.nodes[nodeIndex] = {
                ...draft.nodes[nodeIndex],
                data: { ...draft.nodes[nodeIndex].data, ...data }
              }
            }
          })
        },

        removeNode: (id) => {
          get().pushHistory((draft) => {
            draft.nodes = draft.nodes.filter(node => node.id !== id)
            draft.edges = draft.edges.filter(
              edge => edge.source !== id && edge.target !== id
            )
            if (get().selectedNodeId === id) {
              set({ selectedNodeId: null })
            }
          })
        },

        deleteNode: (id) => {
          get().removeNode(id)
          set({ contextMenu: null })
        },

        copyNode: (id) => set({
          copiedNodeId: id,
          contextMenu: null,
        }),

        pasteNode: () => {
          const { copiedNodeId, nodes } = get()
          if (!copiedNodeId) return

          const originalNode = nodes.find((n) => n.id === copiedNodeId)
          if (!originalNode) return

          const newNodeId = generateId()
          const newNode: RFNode = {
            ...originalNode,
            id: newNodeId,
            position: {
              x: originalNode.position.x + 50,
              y: originalNode.position.y + 50,
            },
            data: {
              ...originalNode.data,
              id: newNodeId,
              title: `${originalNode.data.title} (副本)`,
            },
          }

          get().pushHistory((draft) => {
            draft.nodes.push(newNode)
          })
          set({ contextMenu: null })
        },

        addEdge: (edge) => {
          get().pushHistory((draft) => { draft.edges.push(edge) })
        },

        removeEdge: (id) => {
          get().pushHistory((draft) => {
            draft.edges = draft.edges.filter(edge => edge.id !== id)
          })
        },

        loadCanvasData: (state, _nodeTree) => {
          set({
            nodes: [],
            edges: [],
            viewport: state.viewport,
            isLoading: false,
            isDirty: false,
            past: [],
            future: [],
            canUndo: false,
            canRedo: false,
          })
        },

        getCanvasState: () => {
          const { viewport } = get()
          return {
            viewport,
            node_positions: {},
            connections: [],
          }
        },

        reset: () => set(initialState),
      }),
      {
        name: 'canvas-storage',
        partialize: (state) => ({
          nodes: state.nodes,
          edges: state.edges,
          viewport: state.viewport,
          past: state.past,
          future: state.future,
        }),
      }
    ),
    { name: 'CanvasStore' }
  )
)
