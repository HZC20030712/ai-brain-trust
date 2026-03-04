import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import Dashboard from '../pages/Dashboard'
import { mockMeetings } from '../test/mocks'

vi.mock('../services/api', () => ({
  meetingApi: {
    getAll: vi.fn().mockResolvedValue({
      data: {
        data: {
          items: mockMeetings,
          total: 2,
        },
      },
    }),
  },
}))

vi.mock('../stores/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: '1', username: 'testuser', email: 'test@example.com' },
    token: 'mock-token',
    isAuthenticated: true,
    login: vi.fn(),
    logout: vi.fn(),
    initialize: vi.fn(),
  })),
}))

describe('Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render dashboard with stats', async () => {
    render(
      <BrowserRouter>
        <Dashboard />
      </BrowserRouter>
    )

    // Wait for data to load
    await waitFor(() => {
      expect(screen.getByText('欢迎回来')).toBeInTheDocument()
    })

    // Check stats are displayed
    expect(screen.getByText('总会议数')).toBeInTheDocument()
    expect(screen.getByText('进行中')).toBeInTheDocument()
  })

  it('should show recent meetings', async () => {
    render(
      <BrowserRouter>
        <Dashboard />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('微服务架构拆分方案')).toBeInTheDocument()
    })
  })

  it('should show quick actions', async () => {
    render(
      <BrowserRouter>
        <Dashboard />
      </BrowserRouter>
    )

    expect(screen.getByText('创建新会议')).toBeInTheDocument()
    expect(screen.getByText('专家库')).toBeInTheDocument()
    expect(screen.getByText('系统设置')).toBeInTheDocument()
  })

  it('should navigate to create meeting when clicking button', async () => {
    render(
      <BrowserRouter>
        <Dashboard />
      </BrowserRouter>
    )

    const newMeetingButton = screen.getByText('新建会议')
    expect(newMeetingButton).toHaveAttribute('href', '/meetings/new')
  })
})
