import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Plus, Users, Settings, X } from 'lucide-react'
import { meetingApi, agentApi } from '../services/api'

export default function CreateMeeting() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [experts, setExperts] = useState<any[]>([])
  const [formData, setFormData] = useState({
    title: '',
    topic: '',
    requirements: '',
    maxRounds: 10,
    constraints: [] as string[],
    selectedRoles: [] as string[],
    settings: {
      autoSummaryInterval: 5,
      enableFactCheck: true,
      consensusThreshold: 0.7,
    },
  })

  const loadExperts = async () => {
    try {
      const res = await agentApi.getExperts()
      setExperts(res.data.data || [])
    } catch (error) {
      console.error('Failed to load experts:', error)
    }
  }

  const handleNext = () => {
    if (step === 1 && formData.title) {
      loadExperts()
    }
    setStep((s) => Math.min(s + 1, 3))
  }

  const handleBack = () => setStep((s) => Math.max(s - 1, 1))

  const handleSubmit = async () => {
    if (!formData.title || formData.selectedRoles.length === 0) return

    setLoading(true)
    try {
      // Create meeting
      const meetingRes = await meetingApi.create({
        title: formData.title,
        topic: formData.topic,
        requirements: formData.requirements,
        maxRounds: formData.maxRounds,
        constraints: formData.constraints,
        settings: formData.settings,
      })

      const meetingId = meetingRes.data.data.id

      // Add roles to meeting
      for (const roleId of formData.selectedRoles) {
        await agentApi.addRoleToMeeting(meetingId, {
          templateId: roleId,
        })
      }

      navigate(`/meetings/${meetingId}`)
    } catch (error) {
      console.error('Failed to create meeting:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleRole = (roleId: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedRoles: prev.selectedRoles.includes(roleId)
        ? prev.selectedRoles.filter((id) => id !== roleId)
        : [...prev.selectedRoles, roleId],
    }))
  }

  const addConstraint = () => {
    setFormData((prev) => ({
      ...prev,
      constraints: [...prev.constraints, ''],
    }))
  }

  const updateConstraint = (index: number, value: string) => {
    setFormData((prev) => ({
      ...prev,
      constraints: prev.constraints.map((c, i) => (i === index ? value : c)),
    }))
  }

  const removeConstraint = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      constraints: prev.constraints.filter((_, i) => i !== index),
    }))
  }

  const containerVariants = {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0 },
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="max-w-3xl mx-auto space-y-6"
    >
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          to="/meetings"
          className="glass-panel p-2 rounded-full hover:scale-105 transition-transform"
        >
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h2 className="font-serif-display text-2xl font-bold">创建新会议</h2>
          <p className="text-sm opacity-60">第 {step}/3 步</p>
        </div>
      </div>

      {/* Progress */}
      <div className="flex gap-2">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`h-1 flex-1 rounded-full transition-all ${
              s <= step ? 'bg-[var(--accent-primary)]' : 'bg-[var(--glass-border)]'
            }`}
          />
        ))}
      </div>

      {/* Step 1: Basic Info */}
      {step === 1 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-panel rounded-2xl p-8 space-y-6"
        >
          <h3 className="font-bold text-lg">会议基本信息</h3>

          <div>
            <label className="block text-sm font-medium mb-2">会议标题 *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
              placeholder="例如：微服务架构拆分方案"
              className="glass-input w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">议题</label>
            <textarea
              value={formData.topic}
              onChange={(e) => setFormData((p) => ({ ...p, topic: e.target.value }))}
              placeholder="详细描述会议讨论的核心问题..."
              rows={3}
              className="glass-input w-full resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">需求描述</label>
            <textarea
              value={formData.requirements}
              onChange={(e) => setFormData((p) => ({ ...p, requirements: e.target.value }))}
              placeholder="具体的功能需求、业务目标等..."
              rows={3}
              className="glass-input w-full resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">最大轮次</label>
            <input
              type="number"
              value={formData.maxRounds}
              onChange={(e) => setFormData((p) => ({ ...p, maxRounds: parseInt(e.target.value) || 10 }))}
              min={1}
              max={100}
              className="glass-input w-32"
            />
          </div>
        </motion.div>
      )}

      {/* Step 2: Select Roles */}
      {step === 2 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-panel rounded-2xl p-8 space-y-6"
        >
          <h3 className="font-bold text-lg">选择参与专家</h3>
          <p className="text-sm opacity-60">选择至少一位专家参与讨论</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {experts.map((expert: any) => (
              <button
                key={expert.id}
                onClick={() => toggleRole(expert.id)}
                className={`p-4 rounded-xl text-left transition-all ${
                  formData.selectedRoles.includes(expert.id)
                    ? 'glass-panel border-2 border-[var(--accent-primary)]'
                    : 'glass-panel hover:bg-white/10'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center text-white font-bold">
                    {expert.roleName.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{expert.roleName}</p>
                    <p className="text-sm opacity-60 line-clamp-2">{expert.personality}</p>
                  </div>
                  {formData.selectedRoles.includes(expert.id) && (
                    <div className="w-6 h-6 rounded-full bg-[var(--accent-primary)] flex items-center justify-center text-white text-xs">
                      ✓
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Step 3: Settings */}
      {step === 3 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-panel rounded-2xl p-8 space-y-6"
        >
          <h3 className="font-bold text-lg">会议设置</h3>

          <div>
            <label className="block text-sm font-medium mb-2">资源约束</label>
            <div className="space-y-2">
              {formData.constraints.map((c, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    type="text"
                    value={c}
                    onChange={(e) => updateConstraint(i, e.target.value)}
                    placeholder="例如：预算100万"
                    className="glass-input flex-1"
                  />
                  <button
                    onClick={() => removeConstraint(i)}
                    className="p-2 rounded-lg hover:bg-white/10"
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}
              <button
                onClick={addConstraint}
                className="flex items-center gap-1 text-sm text-[var(--accent-primary)]"
              >
                <Plus size={16} />
                添加约束
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">共识阈值</label>
            <input
              type="range"
              min={0.5}
              max={1}
              step={0.05}
              value={formData.settings.consensusThreshold}
              onChange={(e) =>
                setFormData((p) => ({
                  ...p,
                  settings: { ...p.settings, consensusThreshold: parseFloat(e.target.value) },
                }))
              }
              className="w-full"
            />
            <p className="text-sm opacity-60 mt-1">
              {Math.round(formData.settings.consensusThreshold * 100)}% 共识度触发决策
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="enableFactCheck"
              checked={formData.settings.enableFactCheck}
              onChange={(e) =>
                setFormData((p) => ({
                  ...p,
                  settings: { ...p.settings, enableFactCheck: e.target.checked },
                }))
              }
              className="w-4 h-4 rounded"
            />
            <label htmlFor="enableFactCheck" className="text-sm">
              启用事实核查
            </label>
          </div>
        </motion.div>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <button
          onClick={handleBack}
          disabled={step === 1}
          className="glass-button-secondary px-6 py-3 rounded-full disabled:opacity-30"
        >
          上一步
        </button>

        {step < 3 ? (
          <button
            onClick={handleNext}
            disabled={step === 1 && !formData.title}
            className="glass-button px-6 py-3 rounded-full disabled:opacity-50"
          >
            下一步
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={loading || formData.selectedRoles.length === 0}
            className="glass-button px-8 py-3 rounded-full disabled:opacity-50"
          >
            {loading ? '创建中...' : '创建会议'}
          </button>
        )}
      </div>
    </motion.div>
  )
}
