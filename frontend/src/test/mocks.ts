import { vi } from 'vitest'

// Mock API responses
export const mockMeetings = [
  {
    id: 'mt_1',
    title: '微服务架构拆分方案',
    topic: '设计电商订单系统的微服务拆分方案',
    status: 'running',
    currentRound: 3,
    maxRounds: 10,
    roleCount: 5,
    createdAt: '2024-01-15T09:00:00Z',
  },
  {
    id: 'mt_2',
    title: '数据库选型讨论',
    topic: '选择适合的数据库方案',
    status: 'completed',
    currentRound: 10,
    maxRounds: 10,
    roleCount: 3,
    createdAt: '2024-01-14T10:00:00Z',
  },
]

export const mockRoles = [
  {
    id: 'role_1',
    roleName: 'CTO',
    roleType: 'expert',
    avatarUrl: null,
    expertise: ['Architecture', 'System Design'],
    personality: 'Technical leader',
  },
  {
    id: 'role_2',
    roleName: '主裁判',
    roleType: 'referee',
    avatarUrl: null,
    expertise: ['Process Management'],
    personality: 'Neutral and fair',
  },
]

export const mockMessages = [
  {
    id: 'msg_1',
    content: '我建议采用领域驱动设计来拆分服务。',
    role: {
      id: 'role_1',
      name: 'CTO',
      roleType: 'expert',
    },
    createdAt: '2024-01-15T09:05:00Z',
  },
  {
    id: 'msg_2',
    content: '同意，DDD可以帮助我们明确边界。',
    role: {
      id: 'role_3',
      name: '架构师',
      roleType: 'expert',
    },
    createdAt: '2024-01-15T09:07:00Z',
  },
]

export const mockConsensus = {
  overallScore: 75,
  dimensionScores: {
    goal: 80,
    approach: 70,
    risk: 75,
    timeline: 80,
    budget: 70,
  },
  agentAlignments: [
    { roleId: 'role_1', averageScore: 80 },
    { roleId: 'role_2', averageScore: 75 },
    { roleId: 'role_3', averageScore: 70 },
  ],
  lastUpdated: '2024-01-15T10:00:00Z',
}

// Mock API functions
export const mockApi = {
  meeting: {
    getAll: vi.fn().mockResolvedValue({ data: { data: { items: mockMeetings, total: 2 } } }),
    getById: vi.fn().mockResolvedValue({ data: { data: { ...mockMeetings[0], statistics: { totalMessages: 28, consensusScore: 75 } } } }),
    create: vi.fn().mockResolvedValue({ data: { data: { id: 'mt_1' } } }),
    update: vi.fn().mockResolvedValue({ data: { data: {} } }),
    updateStatus: vi.fn().mockResolvedValue({ data: { data: { status: 'running' } } }),
  },
  agent: {
    getExperts: vi.fn().mockResolvedValue({ data: { data: mockRoles } }),
    getTemplates: vi.fn().mockResolvedValue({ data: { data: mockRoles } }),
    getMeetingRoles: vi.fn().mockResolvedValue({ data: { data: mockRoles } }),
  },
  discussion: {
    getMessages: vi.fn().mockResolvedValue({ data: { data: { items: mockMessages, total: 2 } } }),
    getConsensus: vi.fn().mockResolvedValue({ data: { data: mockConsensus } }),
  },
  auth: {
    login: vi.fn().mockResolvedValue({
      data: {
        data: {
          user: { id: '1', username: 'testuser', email: 'test@example.com' },
          token: 'mock-token',
        },
      },
    }),
  },
}

// Mock useAuthStore
export const mockAuthStore = {
  user: { id: '1', username: 'testuser', email: 'test@example.com' },
  token: 'mock-token',
  isAuthenticated: true,
  login: vi.fn(),
  logout: vi.fn(),
  initialize: vi.fn(),
}
