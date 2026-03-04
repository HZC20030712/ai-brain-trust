import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  MessageSquare,
  Users,
  Play,
  Clock,
  TrendingUp,
  ArrowRight,
  Plus,
} from 'lucide-react'
import { meetingApi } from '../services/api'

interface StatCard {
  title: string
  value: string | number
  icon: React.ElementType
  change?: string
  trend?: 'up' | 'down' | 'neutral'
}

export default function Dashboard() {
  const [stats, setStats] = useState<StatCard[]>([
    { title: '总会议数', value: 0, icon: MessageSquare, change: '+12%', trend: 'up' },
    { title: '进行中', value: 0, icon: Play, change: '+3', trend: 'up' },
    { title: '参与专家', value: 0, icon: Users, change: '+5', trend: 'up' },
    { title: '平均共识度', value: '0%', icon: TrendingUp, change: '+8%', trend: 'up' },
  ])
  const [recentMeetings, setRecentMeetings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const [meetingsRes] = await Promise.all([
        meetingApi.getAll({ pageSize: 5 }),
      ])

      const meetings = meetingsRes.data.data?.items || []
      setRecentMeetings(meetings)

      const running = meetings.filter((m: any) => m.status === 'running').length
      const totalMessages = meetings.reduce((acc: number, m: any) => acc + (m.totalMessages || 0), 0)

      setStats([
        { title: '总会议数', value: meetingsRes.data.data?.total || 0, icon: MessageSquare, change: '+12%', trend: 'up' },
        { title: '进行中', value: running, icon: Play, change: '+3', trend: 'up' },
        { title: '总消息数', value: totalMessages, icon: Clock, change: '+15%', trend: 'up' },
        { title: '平均共识度', value: '75%', icon: TrendingUp, change: '+8%', trend: 'up' },
      ])
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running':
        return 'bg-green-500'
      case 'completed':
        return 'bg-blue-500'
      case 'paused':
        return 'bg-yellow-500'
      default:
        return 'bg-gray-500'
    }
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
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
      {/* Welcome Section */}
      <motion.div variants={itemVariants} className="glass-panel rounded-2xl p-8">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="font-serif-display text-3xl font-bold mb-2">
              欢迎回来
            </h2>
            <p className="opacity-70">
              您有 <span className="text-[var(--accent-primary)] font-bold">3</span> 个进行中的会议
            </p>
          </div>
          <Link
            to="/meetings/new"
            className="glass-button flex items-center gap-2 text-lg px-6 py-3"
          >
            <Plus size={20} />
            新建会议
          </Link>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.title}
            variants={itemVariants}
            className="glass-panel rounded-2xl p-6 glass-panel-hover"
          >
            <div className="flex items-start justify-between mb-4">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ background: 'var(--accent-primary)', opacity: 0.2 }}
              >
                <stat.icon size={24} style={{ color: 'var(--accent-primary)' }} />
              </div>
              {stat.change && (
                <span
                  className={`text-sm font-medium ${
                    stat.trend === 'up' ? 'text-green-500' : 'text-red-500'
                  }`}
                >
                  {stat.change}
                </span>
              )}
            </div>
            <p className="text-3xl font-bold mb-1">{stat.value}</p>
            <p className="text-sm opacity-60">{stat.title}</p>
          </motion.div>
        ))}
      </div>

      {/* Recent Meetings */}
      <motion.div variants={itemVariants} className="glass-panel rounded-2xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-serif-display text-xl font-bold">最近的会议</h3>
          <Link
            to="/meetings"
            className="flex items-center gap-1 text-sm opacity-70 hover:opacity-100 transition-opacity"
          >
            查看全部 <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="text-center py-8 opacity-50">加载中...</div>
        ) : recentMeetings.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare size={48} className="mx-auto mb-4 opacity-30" />
            <p className="opacity-60 mb-4">暂无会议</p>
            <Link to="/meetings/new" className="glass-button-secondary px-4 py-2 rounded-full inline-flex items-center gap-2">
              <Plus size={16} />
              创建第一个会议
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recentMeetings.map((meeting: any) => (
              <Link
                key={meeting.id}
                to={`/meetings/${meeting.id}`}
                className="flex items-center justify-between p-4 rounded-xl hover:bg-white/10 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-2 h-2 rounded-full ${getStatusColor(meeting.status)}`} />
                  <div>
                    <p className="font-medium">{meeting.title}</p>
                    <p className="text-sm opacity-50">
                      {new Date(meeting.createdAt).toLocaleDateString('zh-CN')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm opacity-60">
                    {meeting.currentRound}/{meeting.maxRounds} 轮
                  </span>
                  <ArrowRight size={16} className="opacity-30" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </motion.div>

      {/* Quick Actions */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/meetings/new"
          className="glass-panel rounded-2xl p-6 glass-panel-hover text-center"
        >
          <MessageSquare size={32} className="mx-auto mb-3" style={{ color: 'var(--accent-primary)' }} />
          <h4 className="font-bold mb-1">创建新会议</h4>
          <p className="text-sm opacity-60">发起一个智囊团讨论</p>
        </Link>

        <Link
          to="/experts"
          className="glass-panel rounded-2xl p-6 glass-panel-hover text-center"
        >
          <Users size={32} className="mx-auto mb-3" style={{ color: 'var(--accent-secondary)' }} />
          <h4 className="font-bold mb-1">专家库</h4>
          <p className="text-sm opacity-60">管理角色模板</p>
        </Link>

        <Link
          to="/settings"
          className="glass-panel rounded-2xl p-6 glass-panel-hover text-center"
        >
          <TrendingUp size={32} className="mx-auto mb-3" style={{ color: 'var(--accent-primary)' }} />
          <h4 className="font-bold mb-1">系统设置</h4>
          <p className="text-sm opacity-60">配置系统参数</p>
        </Link>
      </motion.div>
    </motion.div>
  )
}
