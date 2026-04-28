import React, { useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import { ErrorBoundary } from 'react-error-boundary'
import Editor from './views/Editor/Editor'
import OfflineIndicator from './components/OfflineIndicator'
import ErrorFallback from './components/ErrorFallback'

function App() {
  useEffect(() => {
    // Test backend connectivity
    fetch('/api/health')
      .then(res => res.json())
      .then(data => console.log('✅ 后端连通:', data))
      .catch(err => console.error('❌ 后端连接失败:', err));
  }, []);

  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <div className="min-h-screen bg-gray-50">
        <OfflineIndicator />

        <Routes>
          <Route path="/" element={<Editor />} />
          <Route path="/project/:projectId" element={<Editor />} />
        </Routes>
      </div>
    </ErrorBoundary>
  )
}

export default App