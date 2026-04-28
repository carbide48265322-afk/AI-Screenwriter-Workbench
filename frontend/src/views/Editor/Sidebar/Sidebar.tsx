import React from 'react'

const Sidebar: React.FC = () => {
  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">资源池</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">人物</h3>
            <div className="space-y-2">
              <div className="p-2 bg-blue-50 rounded border border-blue-200 text-sm">
                暂无人物
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">场景</h3>
            <div className="space-y-2">
              <div className="p-2 bg-green-50 rounded border border-green-200 text-sm">
                暂无场景
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Sidebar