import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MessageSquare,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
  Search,
  Bell,
  Sun,
  Moon,
} from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'

export default function Layout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isDarkMode, setIsDarkMode] = useState(false)
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  useEffect(() => {
    const savedTheme = localStorage.getItem('nexus_style_theme')
    if (savedTheme === 'dark') {
      setIsDarkMode(true)
      document.body.classList.add('dark')
    }
  }, [])

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode)
    document.body.classList.toggle('dark')
    localStorage.setItem('nexus_style_theme', isDarkMode ? 'light' : 'dark')
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navItems = [
    { to: '/', icon: MessageSquare, label: '仪表盘' },
    { to: '/meetings', icon: Users, label: '会议' },
    { to: '/experts', icon: Users, label: '专家库' },
    { to: '/settings', icon: Settings, label: '设置' },
  ]

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="glass-panel sticky top-4 z-50 mx-4 rounded-2xl px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center border"
              style={{
                background: 'var(--glass-bg)',
                borderColor: 'var(--accent-primary)',
              }}
            >
              <Users
                className="text-lg"
                style={{ color: 'var(--accent-primary)' }}
              />
            </div>
            <div>
              <h1 className="font-serif-display text-xl font-bold leading-none">
                AI Brain Trust
              </h1>
              <p className="text-xs uppercase tracking-widest opacity-60 mt-1">
                智能会议系统
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Search */}
          <div className="relative hidden md:block">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50"
              size={16}
            />
            <input
              type="text"
              placeholder="搜索会议..."
              className="glass-input pl-10 pr-4 py-2 text-sm w-64"
            />
          </div>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="glass-panel p-2 rounded-full hover:scale-105 transition-transform"
          >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* Notifications */}
          <button className="glass-panel p-2 rounded-full hover:scale-105 transition-transform relative">
            <Bell size={18} />
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">
              3
            </span>
          </button>

          {/* User Menu */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center text-white font-bold">
              {user?.username?.charAt(0).toUpperCase() || 'U'}
            </div>
            <button
              onClick={handleLogout}
              className="glass-panel p-2 rounded-full hover:scale-105 transition-transform text-red-500"
              title="退出登录"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <AnimatePresence>
          {isSidebarOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 240, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <nav className="p-4 space-y-2">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                        isActive
                          ? 'glass-panel bg-[var(--accent-primary)]/20 text-[var(--accent-primary)]'
                          : 'hover:bg-white/10'
                      }`
                    }
                  >
                    <item.icon size={20} />
                    <span className="font-medium">{item.label}</span>
                  </NavLink>
                ))}

                <NavLink
                  to="/meetings/new"
                  className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[var(--accent-primary)] text-white mt-4 hover:opacity-90 transition-opacity"
                >
                  <Plus size={20} />
                  <span className="font-medium">新建会议</span>
                </NavLink>
              </nav>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
