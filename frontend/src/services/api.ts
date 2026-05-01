const API_BASE = 'http://localhost:8000/api/v1'

interface ApiConfig {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  headers: Record<string, string>
  body?: string
}

class ApiService {
  private accessToken: string | null = null

  setAccessToken(token: string) {
    this.accessToken = token
    localStorage.setItem('access_token', token)
  }

  clearTokens() {
    this.accessToken = null
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  }

  getAccessToken(): string | null {
    if (!this.accessToken) {
      this.accessToken = localStorage.getItem('access_token')
    }
    return this.accessToken
  }

  private async request<T>(url: string, config: ApiConfig): Promise<T> {
    const token = this.getAccessToken()
    const headers = { ...config.headers }
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const fullUrl = `${API_BASE}${url}`
    
    try {
      const response = await fetch(fullUrl, {
        method: config.method,
        headers,
        body: config.body,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'API request failed')
      }

      return data
    } catch (error) {
      throw error
    }
  }

  async get<T>(url: string): Promise<T> {
    return this.request<T>(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    })
  }

  async post<T>(url: string, data?: Record<string, unknown>): Promise<T> {
    return this.request<T>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined
    })
  }

  async put<T>(url: string, data?: Record<string, unknown>): Promise<T> {
    return this.request<T>(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined
    })
  }

  async patch<T>(url: string, data?: Record<string, unknown>): Promise<T> {
    return this.request<T>(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined
    })
  }

  async delete<T>(url: string): Promise<T> {
    return this.request<T>(url, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

export const api = new ApiService()
