import { create } from 'zustand'
import { api } from '../services/api'

interface Project {
  id: string
  title: string
  description?: string
  status: string
  created_at: string
  updated_at: string
}

interface ProjectStore {
  projects: Project[]
  currentProject: Project | null
  isLoading: boolean
  error: string | null
  fetchProjects: () => Promise<void>
  fetchProject: (id: string) => Promise<void>
  createProject: (title: string, description?: string) => Promise<Project | null>
  updateProject: (id: string, title: string, description?: string) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  setCurrentProject: (project: Project | null) => void
  clearError: () => void
}

export const useProjectStore = create<ProjectStore>((set) => ({
  projects: [],
  currentProject: null,
  isLoading: false,
  error: null,

  fetchProjects: async () => {
    set({ isLoading: true, error: null })
    try {
      const projects = await api.get<Project[]>('/projects')
      set({ projects, isLoading: false })
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false })
    }
  },

  fetchProject: async (id: string) => {
    set({ isLoading: true, error: null })
    try {
      const project = await api.get<Project>(`/projects/${id}`)
      set({ currentProject: project, isLoading: false })
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false })
    }
  },

  createProject: async (title: string, description?: string) => {
    set({ isLoading: true, error: null })
    try {
      const project = await api.post<Project>('/projects', { title, description })
      set((state) => ({ projects: [...state.projects, project], isLoading: false }))
      return project
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false })
      return null
    }
  },

  updateProject: async (id: string, title: string, description?: string) => {
    set({ isLoading: true, error: null })
    try {
      const project = await api.put<Project>(`/projects/${id}`, { title, description })
      set((state) => ({
        projects: state.projects.map((p) => (p.id === id ? project : p)),
        currentProject: state.currentProject?.id === id ? project : state.currentProject,
        isLoading: false,
      }))
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false })
    }
  },

  deleteProject: async (id: string) => {
    set({ isLoading: true, error: null })
    try {
      await api.delete(`/projects/${id}`)
      set((state) => ({
        projects: state.projects.filter((p) => p.id !== id),
        currentProject: state.currentProject?.id === id ? null : state.currentProject,
        isLoading: false,
      }))
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false })
    }
  },

  setCurrentProject: (project: Project | null) => {
    set({ currentProject: project })
  },

  clearError: () => set({ error: null }),
}))
