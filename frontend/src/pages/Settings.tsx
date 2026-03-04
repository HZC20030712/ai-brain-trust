import { useState } from 'react'
import { motion } from 'framer-motion'
import { User, Bell, Palette, Shield, Key, Moon, Sun, Globe } from 'lucide-react'

export default function Settings() {
  const [isDarkMode, setIsDarkMode] = useState(false)
  const [notifications, setNotifications] = useState({
    email: true,
    meeting: true,
    consensus: false,
  })

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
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
      className="max-w-2xl mx-auto space-y-6"
    >
      <motion.div variants={itemVariants}>
        <h2 className="font-serif-display text-2xl font-bold">系统设置</h2>
        <p className="text-sm opacity-60 mt-1">管理您的账户和系统偏好</p>
      </motion.div>

      {/* Profile */}
      <motion.div variants={itemVariants} className="glass-panel rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <User size={20} />
          <h3 className="font-bold">账户信息</h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">用户名</label>
            <input
              type="text"
              defaultValue="architect001"
              className="glass-input w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">邮箱</label>
            <input
              type="email"
              defaultValue="architect@example.com"
              className="glass-input w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">头像</label>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center text-white text-2xl font-bold">
                A
              </div>
              <button className="glass-button-secondary px-4 py-2 rounded-full text-sm">
                更换头像
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Appearance */}
      <motion.div variants={itemVariants} className="glass-panel rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <Palette size={20} />
          <h3 className="font-bold">外观</h3>
        </div>

        <div className="flex items-center justify-between p-4 rounded-xl hover:bg-white/10">
          <div className="flex items-center gap-3">
            {isDarkMode ? <Moon size={20} /> : <Sun size={20} />}
            <div>
              <p className="font-medium">深色模式</p>
              <p className="text-sm opacity-60">切换深色/浅色主题</p>
            </div>
          </div>
          <button
            onClick={() => {
              setIsDarkMode(!isDarkMode)
              document.body.classList.toggle('dark')
              localStorage.setItem('nexus_style_theme', isDarkMode ? 'light' : 'dark')
            }}
            className={`w-12 h-6 rounded-full transition-colors ${
              isDarkMode ? 'bg-[var(--accent-primary)]' : 'bg-gray-400'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow transform transition-transform ${
                isDarkMode ? 'translate-x-6' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </motion.div>

      {/* Notifications */}
      <motion.div variants={itemVariants} className="glass-panel rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <Bell size={20} />
          <h3 className="font-bold">通知设置</h3>
        </div>

        <div className="space-y-3">
          {[
            { key: 'email', label: '邮件通知', desc: '接收会议更新的邮件提醒' },
            { key: 'meeting', label: '会议通知', desc: '实时接收会议进行中的提醒' },
            { key: 'consensus', label: '共识度提醒', desc: '当共识度发生变化时通知' },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between p-4 rounded-xl hover:bg-white/10"
            >
              <div>
                <p className="font-medium">{item.label}</p>
                <p className="text-sm opacity-60">{item.desc}</p>
              </div>
              <button
                onClick={() =>
                  setNotifications((prev) => ({
                    ...prev,
                    [item.key]: !prev[item.key as keyof typeof prev],
                  }))
                }
                className={`w-12 h-6 rounded-full transition-colors ${
                  notifications[item.key as keyof typeof notifications]
                    ? 'bg-[var(--accent-primary)]'
                    : 'bg-gray-400'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transform transition-transform ${
                    notifications[item.key as keyof typeof notifications]
                      ? 'translate-x-6'
                      : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Security */}
      <motion.div variants={itemVariants} className="glass-panel rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <Shield size={20} />
          <h3 className="font-bold">安全设置</h3>
        </div>

        <div className="space-y-3">
          <button className="w-full flex items-center justify-between p-4 rounded-xl hover:bg-white/10 text-left">
            <div className="flex items-center gap-3">
              <Key size={18} />
              <div>
                <p className="font-medium">修改密码</p>
                <p className="text-sm opacity-60">更新您的账户密码</p>
              </div>
            </div>
          </button>

          <button className="w-full flex items-center justify-between p-4 rounded-xl hover:bg-white/10 text-left">
            <div className="flex items-center gap-3">
              <Shield size={18} />
              <div>
                <p className="font-medium">两步验证</p>
                <p className="text-sm opacity-60">增强账户安全</p>
              </div>
            </div>
            <span className="text-sm text-[var(--accent-primary)]">未启用</span>
          </button>
        </div>
      </motion.div>

      {/* Language */}
      <motion.div variants={itemVariants} className="glass-panel rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <Globe size={20} />
          <h3 className="font-bold">语言</h3>
        </div>

        <select className="glass-input w-full">
          <option value="zh-CN">简体中文</option>
          <option value="en">English</option>
        </select>
      </motion.div>

      {/* Save Button */}
      <motion.div variants={itemVariants} className="flex justify-end gap-4">
        <button className="glass-button-secondary px-6 py-3 rounded-full">
          取消
        </button>
        <button className="glass-button px-6 py-3 rounded-full">
          保存设置
        </button>
      </motion.div>
    </motion.div>
  )
}
