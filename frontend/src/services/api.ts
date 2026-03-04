import axios from 'axios'
import { useAuthStore } from '../stores/authStore'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout()
    }
    return Promise.reject(error)
  }
)

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (data: { username: string; email: string; password: string }) =>
    api.post('/auth/register', data),
}

// Meeting API
export const meetingApi = {
  getAll: (params?: { status?: number; page?: number; pageSize?: number }) =>
    api.get('/meetings', { params }),
  getById: (meetingId: string) => api.get(`/meetings/${meetingId}`),
  create: (data: any) => api.post('/meetings', data),
  update: (meetingId: string, data: any) => api.patch(`/meetings/${meetingId}`, data),
  updateStatus: (meetingId: string, status: string, reason?: string) =>
    api.put(`/meetings/${meetingId}/status`, { status, reason }),
  end: (meetingId: string, force?: boolean) =>
    api.post(`/meetings/${meetingId}/end`, { force }),
  createBranch: (meetingId: string, data: { name: string; forkFromMessageId: string; description?: string }) =>
    api.post(`/meetings/${meetingId}/branches`, data),
}

// Agent API
export const agentApi = {
  getTemplates: (params?: { roleType?: number }) =>
    api.get('/agents/templates', { params }),
  getExperts: () => api.get('/agents/experts'),
  createTemplate: (data: any) => api.post('/agents/templates', data),
  getMeetingRoles: (meetingId: string) =>
    api.get(`/agents/meetings/${meetingId}/roles`),
  addRoleToMeeting: (meetingId: string, data: any) =>
    api.post(`/agents/meetings/${meetingId}/roles`, data),
  removeRoleFromMeeting: (meetingId: string, roleId: string) =>
    api.delete(`/agents/meetings/${meetingId}/roles/${roleId}`),
}

// Discussion API
export const discussionApi = {
  getMessages: (meetingId: string, params?: { branchId?: string; roundNumber?: number; page?: number }) =>
    api.get(`/discussions/${meetingId}/messages`, { params }),
  sendMessage: (meetingId: string, data: { roleId?: string; content: string; messageType?: number }) =>
    api.post(`/discussions/${meetingId}/messages`, data),
  getConsensus: (meetingId: string) => api.get(`/discussions/${meetingId}/consensus`),
}

// Referee API
export const refereeApi = {
  getTokenStatus: (meetingId: string) => api.get(`/referee/${meetingId}/token`),
  allocateToken: (meetingId: string) => api.post(`/referee/${meetingId}/token/allocate`),
  releaseToken: (meetingId: string, roleId: string) =>
    api.post(`/referee/${meetingId}/token/release`, { roleId }),
  advanceRound: (meetingId: string) => api.post(`/referee/${meetingId}/round`),
}

// Voting API
export const votingApi = {
  castVote: (meetingId: string, data: {
    roleId: string
    voteType: number
    confidenceScore: number
    reasoning?: string
    riskDescription?: string
  }) => api.post(`/votes/${meetingId}`, data),
  getVotes: (meetingId: string) => api.get(`/votes/${meetingId}`),
  getResult: (meetingId: string) => api.get(`/votes/${meetingId}/result`),
}

// Export API
export const exportApi = {
  generateReport: (meetingId: string, reportType?: number) =>
    api.post(`/exports/${meetingId}/report`, { reportType }),
  getReports: (meetingId: string) => api.get(`/exports/${meetingId}/reports`),
  getReportById: (reportId: string) => api.get(`/exports/reports/${reportId}`),
  generateOpenClaw: (meetingId: string) =>
    api.post(`/exports/${meetingId}/openclaw`),
}

export default api
