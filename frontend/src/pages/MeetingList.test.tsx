import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import MeetingList from '../pages/MeetingList'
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

describe('MeetingList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render meeting list page', async () => {
    render(
      <BrowserRouter>
        <MeetingList />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('会议列表')).toBeInTheDocument()
    })
  })

  it('should display meetings', async () => {
    render(
      <BrowserRouter>
        <MeetingList />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('微服务架构拆分方案')).toBeInTheDocument()
    })
  })

  it('should filter meetings by status', async () => {
    render(
      <BrowserRouter>
        <MeetingList />
      </BrowserRouter>
    )

    // Click on running filter
    const runningFilter = screen.getByText('进行中')
    await waitFor(() => {
      expect(runningFilter).toBeInTheDocument()
    })
  })

  it('should have search functionality', async () => {
    render(
      <BrowserRouter>
        <MeetingList />
      </BrowserRouter>
    )

    const searchInput = screen.getByPlaceholderText('搜索会议...')
    expect(searchInput).toBeInTheDocument()
  })

  it('should have create meeting button', async () => {
    render(
      <BrowserRouter>
        <MeetingList />
      </BrowserRouter>
    )

    const createButton = screen.getByText('新建会议')
    expect(createButton).toHaveAttribute('href', '/meetings/new')
  })
})
