import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Plus,
  Search,
  Filter,
  MoreVertical,
  Play,
  Pause,
  CheckCircle,
  Clock,
  Users,
} from 'lucide-react'
import { meetingApi } from '../services/api'

const statusMap: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  init: { label: '初始化', color: 'bg-gray-500', icon: Clock },
  preparing: { label: '准备中', color: 'bg-yellow-500', icon: Clock },
  running: { label: '进行中', color: 'bg-green-500', icon: Play },
  paused: { label: '已暂停', color: 'bg-yellow-500', icon: Pause },
  completed: { label: '已完成', color: 'bg-blue-500', icon: CheckCircle },
  archived: { label: '已归档', color: 'bg-gray-500', icon: Clock },
}

export default function MeetingList() {
  const [meetings, setMeetings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    fetchMeetings()
  }, [page, statusFilter])

  const fetchMeetings = async () => {
    try {
      setLoading(true)
      const params: any = { page, pageSize: 10 }
      if (statusFilter !== 'all') {
        const statusMap: Record<string, number> = {
          preparing: 1,
          running: 2,
          paused: 3,
          completed: 4,
          archived: 5,
        }
        params.status = statusMap[statusFilter]
      }

      const res = await meetingApi.getAll(params)
      const data = res.data.data
      setMeetings(data.items || [])
      setTotal(data.total || 0)
    } catch (error) {
      console.error('Failed to fetch meetings:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredMeetings = meetings.filter((m) =>
    m.title.toLowerCase().includes(searchQuery.toLowerCase())
  )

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
          <h2 className="font-serif-display text-2xl font-bold">会议列表</h2>
          <p className="text-sm opacity-60 mt-1">共 {total} 个会议</p>
        </div>
        <Link to="/meetings/new" className="glass-button flex items-center gap-2">
          <Plus size={18} />
          新建会议
        </Link>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants} className="flex gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" size={18} />
          <input
            type="text"
            placeholder="搜索会议..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="glass-input w-full pl-10"
          />
        </div>

        <div className="flex gap-2">
          {['all', 'preparing', 'running', 'completed'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                statusFilter === status
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'glass-panel hover:bg-white/20'
              }`}
            >
              {status === 'all' ? '全部' : statusMap[status]?.label || status}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Meeting List */}
      <motion.div variants={itemVariants} className="space-y-3">
        {loading ? (
          <div className="glass-panel rounded-2xl p-8 text-center">
            <p className="opacity-50">加载中...</p>
          </div>
        ) : filteredMeetings.length === 0 ? (
          <div className="glass-panel rounded-2xl p-12 text-center">
            <Users size={48} className="mx-auto mb-4 opacity-30" />
            <p className="opacity-60 mb-4">没有找到会议</p>
            <Link to="/meetings/new" className="glass-button inline-flex items-center gap-2">
              <Plus size={18} />
              创建会议
            </Link>
          </div>
        ) : (
          filteredMeetings.map((meeting: any) => {
            const status = statusMap[meeting.status] || statusMap.init
            const StatusIcon = status.icon

            return (
              <Link
                key={meeting.id}
                to={`/meetings/${meeting.id}`}
                className="glass-panel rounded-2xl p-6 glass-panel-hover block"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`w-2 h-2 rounded-full ${status.color}`} />
                      <h3 className="font-bold text-lg">{meeting.title}</h3>
                      <span className="text-xs px-2 py-1 rounded-full glass-panel">
                        {status.label}
                      </span>
                    </div>
                    <p className="text-sm opacity-60 mb-3 line-clamp-2">
                      {meeting.topic || '暂无议题描述'}
                    </p>
                    <div className="flex items-center gap-4 text-sm opacity-50">
                      <span className="flex items-center gap-1">
                        <Clock size={14} />
                        {new Date(meeting.createdAt).toLocaleDateString('zh-CN')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users size={14} />
                        {meeting.roleCount || 0} 位专家
                      </span>
                      <span className="flex items-center gap-1">
                        第 {meeting.currentRound}/{meeting.maxRounds} 轮
                      </span>
                    </div>
                  </div>

                  <button
                    className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                    onClick={(e) => {
                      e.preventDefault()
                      // Open menu
                    }}
                  >
                    <MoreVertical size={20} className="opacity-50" />
                  </button>
                </div>
              </Link>
            )
          })
        )}
      </motion.div>

      {/* Pagination */}
      {total > 10 && (
        <motion.div variants={itemVariants} className="flex justify-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="glass-panel px-4 py-2 rounded-full disabled:opacity-30"
          >
            上一页
          </button>
          <span className="px-4 py-2">
            第 {page} 页
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page * 10 >= total}
            className="glass-panel px-4 py-2 rounded-full disabled:opacity-30"
          >
            下一页
          </button>
        </motion.div>
      )}
    </motion.div>
  )
}
