import React from 'react'

const Toolbar: React.FC = () => {
  return (
    <div className="h-14 bg-white border-b border-gray-200 flex items-center px-4">
      <div className="flex items-center space-x-4">
        <h1 className="text-xl font-bold text-gray-900">AI编剧工作台</h1>
      </div>

      <div className="flex-1" />

      <div className="flex items-center space-x-2">
        <button className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm">
          AI生成
        </button>
        <button className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-sm">
          导出
        </button>
      </div>
    </div>
  )
}

export default Toolbar