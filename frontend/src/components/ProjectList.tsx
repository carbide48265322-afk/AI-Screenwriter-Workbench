import React, { useEffect, useState } from 'react'
import { useUserStore } from '../store/userStore'
import { useProjectStore } from '../store/projectStore'
import { Button } from './Button'
import { Input } from './Input'

interface ProjectListProps {
  onSelectProject: (projectId: string) => void
}

export const ProjectList: React.FC<ProjectListProps> = ({ onSelectProject }) => {
  const { user, logout } = useUserStore()
  const { projects, isLoading, fetchProjects, createProject, deleteProject } = useProjectStore()
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [projectTitle, setProjectTitle] = useState('')
  const [projectDescription, setProjectDescription] = useState('')

  useEffect(() => {
    fetchProjects()
  }, [fetchProjects])

  const handleCreateProject = async () => {
    if (!projectTitle) return
    const project = await createProject(projectTitle, projectDescription)
    if (project) {
      setShowCreateModal(false)
      setProjectTitle('')
      setProjectDescription('')
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white">
              欢迎回来，{user?.username}
            </h1>
            <p className="text-slate-400 mt-2">管理您的剧本创作项目</p>
          </div>
          <Button onClick={logout} variant="outline">
            退出
          </Button>
        </div>

        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">我的项目</h2>
          <Button onClick={() => setShowCreateModal(true)}>
            + 新建项目
          </Button>
        </div>

        {isLoading ? (
          <div className="text-slate-400 text-center py-12">加载中...</div>
        ) : projects.length === 0 ? (
          <div className="text-center py-12 bg-slate-800 rounded-lg border border-slate-700">
            <p className="text-slate-400 text-lg mb-4">还没有项目</p>
            <Button onClick={() => setShowCreateModal(true)}>
              + 创建第一个项目
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <div
                key={project.id}
                className="bg-slate-800 rounded-lg p-6 border border-slate-700 hover:border-blue-500 transition-colors cursor-pointer"
                onClick={() => onSelectProject(project.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white">{project.title}</h3>
                    {project.description && (
                      <p className="text-slate-400 mt-2 text-sm">{project.description}</p>
                    )}
                    <p className="text-slate-500 text-xs mt-4">
                      更新于 {new Date(project.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-slate-400 hover:text-red-400"
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation()
                        if (confirm('确定要删除这个项目吗？')) {
                          deleteProject(project.id)
                        }
                      }}
                    >
                      🗑️
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {showCreateModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-slate-800 rounded-lg p-6 w-full max-w-md border border-slate-700">
              <h3 className="text-xl font-semibold text-white mb-6">新建项目</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">项目名称</label>
                  <Input
                    value={projectTitle}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setProjectTitle(e.target.value)}
                    placeholder="例如：我的第一部电影"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    项目描述（可选）
                  </label>
                  <Input
                    value={projectDescription}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setProjectDescription(e.target.value)}
                    placeholder="简单描述一下这个项目"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <Button
                    className="flex-1"
                    onClick={handleCreateProject}
                    disabled={!projectTitle}
                  >
                    创建
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowCreateModal(false)
                      setProjectTitle('')
                      setProjectDescription('')
                    }}
                  >
                    取消
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
