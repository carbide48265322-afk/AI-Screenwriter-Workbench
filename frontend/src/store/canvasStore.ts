import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import type { RFNode, RFEdge, Viewport, CanvasState } from '../types/canvas'

const demoNodes: RFNode[] = [
  {
    id: '1',
    type: 'default',
    position: { x: 100, y: 100 },
    data: {
      appNode: {
        id: '1',
        project_id: 'demo',
        parent_id: null,
        type: 'outline',
        title: '《都市传说》',
        sort_order: 0,
        content: { summary: '一部悬疑短剧，讲述主人公发现隐藏秘密' },
        meta: {},
        version: 1,
        ai_status: 'none',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    },
  },
  {
    id: '2',
    type: 'default',
    position: { x: 100, y: 280 },
    data: {
      appNode: {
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
  },
  {
    id: '3',
    type: 'default',
    position: { x: 400, y: 280 },
    data: {
      appNode: {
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
  },
  {
    id: '4',
    type: 'default',
    position: { x: 100, y: 460 },
    data: {
      appNode: {
        id: '4',
        project_id: 'demo',
        parent_id: '2',
        type: 'episode',
        title: '第1集：深夜来电',
        sort_order: 0,
        content: { episode_number: 1, summary: '接到神秘电话' },
        meta: {},
        version: 1,
        ai_status: 'none',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    },
  },
  {
    id: '5',
    type: 'default',
    position: { x: 700, y: 100 },
    data: {
      appNode: {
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
  },
  {
    id: '6',
    type: 'default',
    position: { x: 700, y: 280 },
    data: {
      appNode: {
        id: '6',
        project_id: 'demo',
        parent_id: null,
        type: 'scene',
        title: '林晓公寓',
        sort_order: 0,
        content: { name: '林晓公寓', type: 'interior', description: '现代简约风格' },
        meta: {},
        version: 1,
        ai_status: 'none',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    },
  },
]

const demoEdges: RFEdge[] = [
  { id: 'e1-2', source: '1', target: '2', type: 'default' },
  { id: 'e1-3', source: '1', target: '3', type: 'default' },
  { id: 'e2-4', source: '2', target: '4', type: 'default' },
]

interface CanvasStore {
  nodes: RFNode[]
  edges: RFEdge[]
  viewport: Viewport
  selectedNodeId: string | null
  isLoading: boolean
  isDirty: boolean

  setNodes: (nodes: RFNode[] | ((nodes: RFNode[]) => RFNode[])) => void
  setEdges: (edges: RFEdge[] | ((edges: RFEdge[]) => RFEdge[])) => void
  setViewport: (viewport: Viewport) => void
  setSelectedNodeId: (id: string | null) => void
  setIsLoading: (loading: boolean) => void
  setIsDirty: (dirty: boolean) => void

  addNode: (node: RFNode) => void
  updateNode: (id: string, data: Partial<RFNode['data']>) => void
  removeNode: (id: string) => void

  addEdge: (edge: RFEdge) => void
  removeEdge: (id: string) => void

  loadCanvasData: (state: CanvasState, nodeTree: unknown) => void
  getCanvasState: () => CanvasState

  reset: () => void
}

const initialState = {
  nodes: demoNodes,
  edges: demoEdges,
  viewport: { x: 0, y: 0, zoom: 1 },
  selectedNodeId: null,
  isLoading: false,
  isDirty: false,
}

export const useCanvasStore = create<CanvasStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        setNodes: (nodes) =>
          set((state) => ({
            nodes: typeof nodes === 'function' ? nodes(state.nodes) : nodes,
            isDirty: true,
          })),

        setEdges: (edges) =>
          set((state) => ({
            edges: typeof edges === 'function' ? edges(state.edges) : edges,
            isDirty: true,
          })),

        setViewport: (viewport) => set({ viewport, isDirty: true }),

        setSelectedNodeId: (id) => set({ selectedNodeId: id }),

        setIsLoading: (isLoading) => set({ isLoading }),

        setIsDirty: (isDirty) => set({ isDirty }),

        addNode: (node) =>
          set((state) => ({
            nodes: [...state.nodes, node],
            isDirty: true,
          })),

        updateNode: (id, data) =>
          set((state) => ({
            nodes: state.nodes.map((node) =>
              node.id === id ? { ...node, data: { ...node.data, ...data } } : node
            ),
            isDirty: true,
          })),

        removeNode: (id) =>
          set((state) => ({
            nodes: state.nodes.filter((node) => node.id !== id),
            edges: state.edges.filter(
              (edge) => edge.source !== id && edge.target !== id
            ),
            selectedNodeId:
              state.selectedNodeId === id ? null : state.selectedNodeId,
            isDirty: true,
          })),

        addEdge: (edge) =>
          set((state) => ({
            edges: [...state.edges, edge],
            isDirty: true,
          })),

        removeEdge: (id) =>
          set((state) => ({
            edges: state.edges.filter((edge) => edge.id !== id),
            isDirty: true,
          })),

        loadCanvasData: (state, _nodeTree) => {
          set({
            nodes: [],
            edges: [],
            viewport: state.viewport,
            isLoading: false,
            isDirty: false,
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
        }),
      }
    ),
    { name: 'CanvasStore' }
  )
)
