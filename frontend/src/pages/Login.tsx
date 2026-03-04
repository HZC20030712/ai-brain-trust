import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, Lock, User, ArrowRight, Loader2 } from 'lucide-react'
import { authApi } from '../services/api'
import { useAuthStore } from '../stores/authStore'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuthStore()
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    username: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      let res
      if (isLogin) {
        res = await authApi.login(formData.email, formData.password)
      } else {
        res = await authApi.register({
          username: formData.username,
          email: formData.email,
          password: formData.password,
        })
      }

      const { user, token } = res.data.data
      login(user, token)
      navigate('/')
    } catch (err: any) {
      setError(err.response?.data?.message || '操作失败，请重试')
    } finally {
      setLoading(false)
    }
  }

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
    <div className="min-h-screen flex items-center justify-center p-4">
      {/* Background Effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-20 blur-3xl animate-float" style={{ background: 'var(--accent-primary)' }} />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full opacity-20 blur-3xl animate-float" style={{ background: 'var(--accent-secondary)', animationDelay: '-3s' }} />
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="w-full max-w-md relative"
      >
        {/* Logo */}
        <motion.div variants={itemVariants} className="text-center mb-8">
          <div className="w-20 h-20 mx-auto rounded-2xl glass-panel flex items-center justify-center mb-4">
            <User size={40} style={{ color: 'var(--accent-primary)' }} />
          </div>
          <h1 className="font-serif-display text-3xl font-bold">AI Brain Trust</h1>
          <p className="opacity-60 mt-2">智能会议系统</p>
        </motion.div>

        {/* Form */}
        <motion.div variants={itemVariants} className="glass-panel rounded-3xl p-8">
          <h2 className="text-xl font-bold text-center mb-6">
            {isLogin ? '登录账户' : '创建账户'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-sm font-medium mb-2">用户名</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" size={18} />
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData((p) => ({ ...p, username: e.target.value }))}
                    placeholder="输入用户名"
                    className="glass-input w-full pl-10"
                    required={!isLogin}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-2">邮箱</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" size={18} />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                  placeholder="example@email.com"
                  className="glass-input w-full pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">密码</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" size={18} />
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                  placeholder="••••••••"
                  className="glass-input w-full pl-10"
                  required
                />
              </div>
            </div>

            {error && (
              <p className="text-red-500 text-sm text-center">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="glass-button w-full py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <>
                  {isLogin ? '登录' : '注册'}
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setIsLogin(!isLogin)
                setError('')
              }}
              className="text-sm opacity-60 hover:opacity-100 transition-opacity"
            >
              {isLogin ? '还没有账户？' : '已有账户？'}{' '}
              <span className="text-[var(--accent-primary)]">
                {isLogin ? '立即注册' : '立即登录'}
              </span>
            </button>
          </div>
        </motion.div>

        {/* Guest Mode */}
        <motion.div variants={itemVariants} className="mt-6 text-center">
          <Link
            to="/"
            className="text-sm opacity-50 hover:opacity-100 transition-opacity"
          >
            以访客身份浏览
          </Link>
        </motion.div>
      </motion.div>
    </div>
  )
}
