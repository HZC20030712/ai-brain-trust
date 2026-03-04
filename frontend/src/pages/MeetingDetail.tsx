import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Users,
  MessageSquare,
  Send,
  Play,
  Pause,
  StopCircle,
  GitBranch,
  Vote,
  FileText,
  Settings,
  BarChart3,
} from 'lucide-react'
import { meetingApi, discussionApi, refereeApi, votingApi, agentApi } from '../services/api'

export default function MeetingDetail() {
  const { meetingId } = useParams<{ meetingId: string }>()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'discussion' | 'roles' | 'consensus' | 'vote'>('discussion')
  const [meeting, setMeeting] = useState<any>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [roles, setRoles] = useState<any[]>([])
  const [consensus, setConsensus] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [newMessage, setNewMessage] = useState('')

  useEffect(() => {
    if (meetingId) {
      fetchMeetingData()
    }
  }, [meetingId])

  const fetchMeetingData = async () => {
    try {
      setLoading(true)
      const [meetingRes, messagesRes, rolesRes, consensusRes] = await Promise.all([
        meetingApi.getById(meetingId!),
        discussionApi.getMessages(meetingId!),
        agentApi.getMeetingRoles(meetingId!),
        discussionApi.getConsensus(meetingId!),
      ])

      setMeeting(meetingRes.data.data)
      setMessages(messagesRes.data.data?.items || [])
      setRoles(rolesRes.data.data || [])
      setConsensus(consensusRes.data.data)
    } catch (error) {
      console.error('Failed to fetch meeting data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return
    try {
      await discussionApi.sendMessage(meetingId!, {
        content: newMessage,
        messageType: 0,
      })
      setNewMessage('')
      fetchMeetingData()
    } catch (error) {
      console.error('Failed to send message:', error)
    }
  }

  const handleStartMeeting = async () => {
    try {
      await meetingApi.updateStatus(meetingId!, 'running')
      fetchMeetingData()
    } catch (error) {
      console.error('Failed to start meeting:', error)
    }
  }

  const handlePauseMeeting = async () => {
    try {
      await meetingApi.updateStatus(meetingId!, 'paused')
      fetchMeetingData()
    } catch (error) {
      console.error('Failed to pause meeting:', error)
    }
  }

  const handleEndMeeting = async () => {
    try {
      await meetingApi.end(meetingId!)
      fetchMeetingData()
    } catch (error) {
      console.error('Failed to end meeting:', error)
    }
  }

  const getRoleColor = (roleType: string) => {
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="opacity-50">加载中...</p>
      </div>
    )
  }

  if (!meeting) {
    return (
      <div className="text-center py-12">
        <p className="opacity-60 mb-4">会议不存在</p>
        <Link to="/meetings" className="glass-button">
          返回会议列表
        </Link>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/meetings')}
            className="glass-panel p-2 rounded-full hover:scale-105 transition-transform"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="font-serif-display text-2xl font-bold">{meeting.title}</h2>
            <p className="text-sm opacity-60">{meeting.topic}</p>
          </div>
        </div>

        <div className="flex gap-2">
          {meeting.status === 'preparing' && (
            <button onClick={handleStartMeeting} className="glass-button flex items-center gap-2">
              <Play size={18} />
              开始会议
            </button>
          )}
          {meeting.status === 'running' && (
            <>
              <button onClick={handlePauseMeeting} className="glass-button-secondary px-4 py-2 rounded-full flex items-center gap-2">
                <Pause size={18} />
                暂停
              </button>
              <button onClick={handleEndMeeting} className="glass-button-secondary px-4 py-2 rounded-full flex items-center gap-2 text-red-500">
                <StopCircle size={18} />
                结束
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[var(--glass-border)] pb-2">
        {[
          { id: 'discussion', label: '讨论', icon: MessageSquare },
          { id: 'roles', label: '角色', icon: Users },
          { id: 'consensus', label: '共识度', icon: BarChart3 },
          { id: 'vote', label: '投票', icon: Vote },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
              activeTab === tab.id
                ? 'glass-panel bg-[var(--accent-primary)]/20 text-[var(--accent-primary)]'
                : 'hover:bg-white/10'
            }`}
          >
            <tab.icon size={18} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-4">
          {activeTab === 'discussion' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-panel rounded-2xl p-6"
            >
              <h3 className="font-bold mb-4">讨论内容</h3>
              <div className="space-y-4 max-h-[500px] overflow-y-auto custom-scrollbar">
                {messages.length === 0 ? (
                  <p className="text-center opacity-50 py-8">暂无消息</p>
                ) : (
                  messages.map((msg: any) => (
                    <div key={msg.id} className="flex gap-3">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 ${getRoleColor(msg.role?.roleType)}`}
                      >
                        {msg.role?.name?.charAt(0) || 'S'}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{msg.role?.name || '系统'}</span>
                          <span className="text-xs opacity-50">
                            {new Date(msg.createdAt).toLocaleTimeString('zh-CN')}
                          </span>
                        </div>
                        <p className="text-sm opacity-80">{msg.content}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Message Input */}
              {meeting.status === 'running' && (
                <div className="mt-4 flex gap-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="输入消息..."
                    className="glass-input flex-1"
                  />
                  <button
                    onClick={handleSendMessage}
                    className="glass-button px-4"
                  >
                    <Send size={18} />
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'consensus' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-panel rounded-2xl p-6"
            >
              <h3 className="font-bold mb-4">共识热力图</h3>
              <div className="text-center py-8">
                <div className="relative w-40 h-40 mx-auto mb-4">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="80"
                      cy="80"
                      r="70"
                      fill="none"
                      stroke="var(--glass-border)"
                      strokeWidth="12"
                    />
                    <circle
                      cx="80"
                      cy="80"
                      r="70"
                      fill="none"
                      stroke="var(--accent-primary)"
                      strokeWidth="12"
                      strokeDasharray={`${(consensus?.overallScore || 0) * 4.4} 440`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-3xl font-bold">{consensus?.overallScore || 0}%</span>
                  </div>
                </div>
                <p className="opacity-60">整体共识度</p>
              </div>
            </motion.div>
          )}

          {activeTab === 'vote' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-panel rounded-2xl p-6"
            >
              <h3 className="font-bold mb-4">投票决策</h3>
              <p className="opacity-60 text-center py-8">点击"发起投票"开始决策</p>
            </motion.div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Meeting Info */}
          <div className="glass-panel rounded-2xl p-6">
            <h3 className="font-bold mb-4">会议信息</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="opacity-60">状态</span>
                <span className="capitalize">{meeting.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-60">当前轮次</span>
                <span>{meeting.currentRound} / {meeting.maxRounds}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-60">共识度</span>
                <span>{meeting.statistics?.consensusScore || 0}%</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-60">消息数</span>
                <span>{meeting.statistics?.totalMessages || 0}</span>
              </div>
            </div>
          </div>

          {/* Roles */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold">参与者</h3>
              <button className="text-sm text-[var(--accent-primary)]">
                + 添加
              </button>
            </div>
            <div className="space-y-2">
              {roles.map((role: any) => (
                <div key={role.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/10">
                  <div className={`w-8 h-8 rounded-full ${getRoleColor(role.roleType)} flex items-center justify-center text-white text-xs font-bold`}>
                    {role.roleName.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{role.roleName}</p>
                    <p className="text-xs opacity-50 capitalize">{role.roleType}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="glass-panel rounded-2xl p-6 space-y-2">
            <button className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-white/10 text-left">
              <GitBranch size={18} />
              创建分支
            </button>
            <button className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-white/10 text-left">
              <Vote size={18} />
              发起投票
            </button>
            <button className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-white/10 text-left">
              <FileText size={18} />
              生成报告
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
