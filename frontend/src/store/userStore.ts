import { create } from 'zustand'
import { api } from '../services/api'

interface User {
  id: string
  email: string
  username: string
  avatar_url?: string
  created_at: string
  updated_at: string
}

interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
}

interface UserStore {
  user: User | null
  isLoading: boolean
  error: string | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, username: string, password: string) => Promise<void>
  logout: () => void
  clearError: () => void
}

export const useUserStore = create<UserStore>((set) => ({
  user: null,
  isLoading: false,
  error: null,
  isAuthenticated: !!localStorage.getItem('access_token'),

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null })
    try {
      const formData = new URLSearchParams()
      formData.append('email', email)
      formData.append('password', password)
      
      const response = await fetch('http://localhost:8000/api/v1/users/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData,
      })
      
      if (!response.ok) {
        throw new Error('Login failed')
      }
      
      const data: TokenResponse = await response.json()
      api.setAccessToken(data.access_token)
      localStorage.setItem('refresh_token', data.refresh_token)
      
      const user = await api.get<User>('/users/me')
      set({ user, isLoading: false, isAuthenticated: true })
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false })
    }
  },

  register: async (email: string, username: string, password: string) => {
    set({ isLoading: true, error: null })
    try {
      const user = await api.post<User>('/users/register', { email, username, password })
      set({ user, isLoading: false, isAuthenticated: true })
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false })
    }
  },

  logout: () => {
    api.clearTokens()
    set({ user: null, isAuthenticated: false, error: null })
  },

  clearError: () => set({ error: null }),
}))
