import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Search, Plus, MoreVertical, Edit, Trash2, Copy } from 'lucide-react'
import { agentApi } from '../services/api'

export default function ExpertLibrary() {
  const [templates, setTemplates] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'system' | 'custom'>('all')

  useEffect(() => {
    fetchTemplates()
  }, [])

  const fetchTemplates = async () => {
    try {
      setLoading(true)
      const res = await agentApi.getTemplates()
      setTemplates(res.data.data || [])
    } catch (error) {
      console.error('Failed to fetch templates:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredTemplates = templates.filter((t) => {
    const matchesSearch = t.roleName.toLowerCase().includes(searchQuery.toLowerCase())
    if (filter === 'all') return matchesSearch
    if (filter === 'system') return matchesSearch && t.isSystem
    if (filter === 'custom') return matchesSearch && !t.isSystem
    return matchesSearch
  })

  const getRoleTypeColor = (roleType: string) => {
    switch (roleType) {
      case 'referee':
        return 'bg-purple-500'
      case 'shadow':
        return 'bg-orange-500'
      case 'fact_checker':
        return 'bg-cyan-500'
      default:
        return 'bg-[var(--accent-primary)]'
    }
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.05 },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex justify-between items-center">
        <div>
          <h2 className="font-serif-display text-2xl font-bold">专家库</h2>
          <p className="text-sm opacity-60 mt-1">管理AI角色模板</p>
        </div>
        <button className="glass-button flex items-center gap-2">
          <Plus size={18} />
          创建模板
        </button>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants} className="flex gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" size={18} />
          <input
            type="text"
            placeholder="搜索角色..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="glass-input w-full pl-10"
          />
        </div>

        <div className="flex gap-2">
          {(['all', 'system', 'custom'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                filter === f
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'glass-panel hover:bg-white/20'
              }`}
            >
              {f === 'all' ? '全部' : f === 'system' ? '系统预设' : '自定义'}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Template Grid */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full text-center py-12">
            <p className="opacity-50">加载中...</p>
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <p className="opacity-60">没有找到角色模板</p>
          </div>
        ) : (
          filteredTemplates.map((template: any) => (
            <div
              key={template.id}
              className="glass-panel rounded-2xl p-6 glass-panel-hover"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-full ${getRoleTypeColor(template.roleType)} flex items-center justify-center text-white font-bold`}>
                    {template.roleName.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold">{template.roleName}</h4>
                    <span className="text-xs px-2 py-0.5 rounded-full glass-panel capitalize">
                      {template.roleType}
                    </span>
                  </div>
                </div>
                <button className="p-1 rounded hover:bg-white/10">
                  <MoreVertical size={18} className="opacity-50" />
                </button>
              </div>

              <p className="text-sm opacity-70 mb-4 line-clamp-3">
                {template.personality || '暂无描述'}
              </p>

              {template.expertise && Array.isArray(template.expertise) && (
                <div className="flex flex-wrap gap-1 mb-4">
                  {template.expertise.slice(0, 3).map((exp: string, i: number) => (
                    <span
                      key={i}
                      className="text-xs px-2 py-1 rounded-full bg-white/10"
                    >
                      {exp}
                    </span>
                  ))}
                  {template.expertise.length > 3 && (
                    <span className="text-xs px-2 py-1 opacity-50">
                      +{template.expertise.length - 3}
                    </span>
                  )}
                </div>
              )}

              <div className="flex gap-2 pt-4 border-t border-[var(--glass-border)]">
                {!template.isSystem && (
                  <>
                    <button className="flex-1 flex items-center justify-center gap-1 p-2 rounded-lg hover:bg-white/10 text-sm">
                      <Edit size={14} />
                      编辑
                    </button>
                    <button className="flex-1 flex items-center justify-center gap-1 p-2 rounded-lg hover:bg-white/10 text-sm text-red-500">
                      <Trash2 size={14} />
                      删除
                    </button>
                  </>
                )}
                {template.isSystem && (
                  <button className="flex-1 flex items-center justify-center gap-1 p-2 rounded-lg hover:bg-white/10 text-sm">
                    <Copy size={14} />
                    复制
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </motion.div>
    </motion.div>
  )
}
