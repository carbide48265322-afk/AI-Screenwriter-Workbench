import React from 'react'
import CanvasContainer from './Canvas/CanvasContainer'
import Sidebar from './Sidebar/Sidebar'
import Panel from './Panel/Panel'
import Toolbar from './Toolbar/Toolbar'

const Editor: React.FC = () => {
  return (
    <div className="h-screen flex flex-col bg-gray-100">
      <Toolbar />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar />

        <div className="flex-1 relative">
          <CanvasContainer />
        </div>

        <Panel />
      </div>
    </div>
  )
}

export default Editor