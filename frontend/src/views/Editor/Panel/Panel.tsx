import React from 'react'

const Panel: React.FC = () => {
  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">属性面板</h2>
      </div>

      <div className="flex-1 p-4">
        <div className="text-center text-gray-500 mt-8">
          <p>选择节点以编辑属性</p>
        </div>
      </div>
    </div>
  )
}

export default Panel