import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter } from 'react-router-dom'
import Login from '../pages/Login'
import * as api from '../services/api'
import { useAuthStore } from '../stores/authStore'

vi.mock('../services/api', () => ({
  authApi: {
    login: vi.fn().mockResolvedValue({
      data: {
        data: {
          user: { id: '1', username: 'testuser', email: 'test@example.com' },
          token: 'mock-token',
        },
      },
    }),
    register: vi.fn().mockResolvedValue({
      data: {
        data: {
          user: { id: '1', username: 'newuser', email: 'new@example.com' },
          token: 'mock-token',
        },
      },
    }),
  },
}))

vi.mock('../stores/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: null,
    token: null,
    isAuthenticated: false,
    login: vi.fn(),
    logout: vi.fn(),
    initialize: vi.fn(),
  })),
}))

describe('Login', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render login form', () => {
    render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    )

    expect(screen.getByText('AI Brain Trust')).toBeInTheDocument()
    expect(screen.getByText('登录账户')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('example@email.com')).toBeInTheDocument()
  })

  it('should show registration form when clicking register link', async () => {
    render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    )

    const registerLink = screen.getByText('立即注册')
    await userEvent.click(registerLink)

    expect(screen.getByText('创建账户')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('输入用户名')).toBeInTheDocument()
  })

  it('should display error message on login failure', async () => {
    vi.mocked(api.authApi.login).mockRejectedValueOnce({
      response: { data: { message: 'Invalid credentials' } },
    })

    render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    )

    const emailInput = screen.getByPlaceholderText('example@email.com')
    const passwordInput = screen.getByPlaceholderText('••••••••')
    const submitButton = screen.getByRole('button', { name: '登录' })

    await userEvent.type(emailInput, 'test@example.com')
    await userEvent.type(passwordInput, 'wrongpassword')
    await userEvent.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument()
    })
  })

  it('should toggle between login and register', async () => {
    render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    )

    // Initially showing login
    expect(screen.getByText('登录账户')).toBeInTheDocument()

    // Switch to register
    await userEvent.click(screen.getByText('立即注册'))
    expect(screen.getByText('创建账户')).toBeInTheDocument()

    // Switch back to login
    await userEvent.click(screen.getByText('立即登录'))
    expect(screen.getByText('登录账户')).toBeInTheDocument()
  })
})
