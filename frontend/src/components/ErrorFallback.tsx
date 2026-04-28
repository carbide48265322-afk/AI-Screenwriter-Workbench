import React from 'react'

interface ErrorFallbackProps {
  error: Error
  resetErrorBoundary: () => void
}

const ErrorFallback: React.FC<ErrorFallbackProps> = ({ error, resetErrorBoundary }) => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">
            应用出现错误
          </h2>
          <p className="text-gray-600 mb-4">
            很抱歉，应用遇到了一个意外错误。
          </p>
          <details className="text-left mb-4">
            <summary className="cursor-pointer text-sm text-gray-500 mb-2">
              错误详情
            </summary>
            <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
              {error.message}
            </pre>
          </details>
          <button
            onClick={resetErrorBoundary}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
          >
            重试
          </button>
        </div>
      </div>
    </div>
  )
}

export default ErrorFallback