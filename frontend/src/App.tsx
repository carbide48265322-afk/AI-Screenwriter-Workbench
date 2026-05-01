import { useState, useEffect } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { useUserStore } from './store/userStore'
import { useProjectStore } from './store/projectStore'
import Editor from './views/Editor/Editor'
import { LoginForm } from './components/LoginForm'
import { RegisterForm } from './components/RegisterForm'
import { ProjectList } from './components/ProjectList'
import OfflineIndicator from './components/OfflineIndicator'
import ErrorFallback from './components/ErrorFallback'

function App() {
  const { isAuthenticated } = useUserStore()
  const { fetchProject, currentProject, setCurrentProject } = useProjectStore()
  const [showLogin, setShowLogin] = useState(true)
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)

  useEffect(() => {
    // Test backend connectivity
    fetch('http://localhost:8000/api/health')
      .then(res => res.json())
      .then(data => console.log('✅ 后端连通:', data))
      .catch(err => console.error('❌ 后端连接失败:', err))
  }, [])

  const handleSelectProject = async (projectId: string) => {
    await fetchProject(projectId)
    setSelectedProjectId(projectId)
  }

  const handleBackToProjects = () => {
    setSelectedProjectId(null)
    setCurrentProject(null)
  }

  if (!isAuthenticated) {
    return showLogin ? (
      <LoginForm onToggleMode={() => setShowLogin(false)} />
    ) : (
      <RegisterForm onToggleMode={() => setShowLogin(true)} />
    )
  }

  if (selectedProjectId && currentProject) {
    return (
      <ErrorBoundary FallbackComponent={ErrorFallback}>
        <div className="min-h-screen bg-gray-50">
          <OfflineIndicator />
          <Editor projectId={selectedProjectId} onBack={handleBackToProjects} />
        </div>
      </ErrorBoundary>
    )
  }

  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <div className="min-h-screen bg-gray-50">
        <OfflineIndicator />
        <ProjectList onSelectProject={handleSelectProject} />
      </div>
    </ErrorBoundary>
  )
}

export default App
