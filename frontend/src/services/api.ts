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
  getTemplateById: (templateId: string) => api.get(`/agents/templates/${templateId}`),
  getExperts: () => api.get('/agents/experts'),
  createTemplate: (data: unknown) => api.post('/agents/templates', data),
  updateTemplate: (templateId: string, data: unknown) => api.patch(`/agents/templates/${templateId}`, data),
  getMeetingRoles: (meetingId: string) =>
    api.get(`/agents/meetings/${meetingId}/roles`),
  addRoleToMeeting: (meetingId: string, data: unknown) =>
    api.post(`/agents/meetings/${meetingId}/roles`, data),
  removeRoleFromMeeting: (meetingId: string, roleId: string) =>
    api.delete(`/agents/meetings/${meetingId}/roles/${roleId}`),
  muteRole: (meetingId: string, roleId: string, muted: boolean, reason?: string, duration?: number) =>
    api.patch(`/agents/meetings/${meetingId}/roles/${roleId}/mute`, { muted, reason, duration }),
  updateMeetingRole: (meetingId: string, roleId: string, data: {
    roleName?: string;
    personality?: string;
    expertise?: unknown;
    systemPrompt?: string;
    weight?: number;
  }) => api.patch(`/agents/meetings/${meetingId}/roles/${roleId}`, data),
}

// Discussion API
export const discussionApi = {
  getMessages: (meetingId: string, params?: { branchId?: string; roundNumber?: number; page?: number; pageSize?: number }) =>
    api.get(`/discussions/${meetingId}/messages`, { params }),
  sendMessage: (meetingId: string, data: {
    roleId?: string;
    content: string;
    thinkingContent?: string;
    messageType?: number;
    branchId?: string;
    parentId?: string;
  }) => api.post(`/discussions/${meetingId}/messages`, data),
  updateMessage: (messageId: string, content: string) =>
    api.patch(`/discussions/messages/${messageId}`, { content }),
  deleteMessage: (messageId: string) => api.delete(`/discussions/messages/${messageId}`),
  addReaction: (messageId: string, roleId: string, reaction: string) =>
    api.post(`/discussions/messages/${messageId}/reactions`, { roleId, reaction }),
  getConsensus: (meetingId: string) => api.get(`/discussions/${meetingId}/consensus`),
}

// Referee API
export const refereeApi = {
  getTokenStatus: (meetingId: string) => api.get(`/referee/${meetingId}/token`),
  allocateToken: (meetingId: string) => api.post(`/referee/${meetingId}/token/allocate`),
  releaseToken: (meetingId: string, roleId: string) =>
    api.post(`/referee/${meetingId}/token/release`, { roleId }),
  advanceRound: (meetingId: string) => api.post(`/referee/${meetingId}/round`),
  requestIntervention: (meetingId: string, roleId: string, reason: string) =>
    api.post(`/referee/${meetingId}/intervene`, { roleId, reason }),
  triggerSummary: (meetingId: string) => api.post(`/referee/${meetingId}/summary`),
  forceConverge: (meetingId: string, reason: string) =>
    api.post(`/referee/${meetingId}/converge`, { reason }),
  sendBackForReview: (meetingId: string, reason: string) =>
    api.post(`/referee/${meetingId}/review`, { reason }),
}

// Voting API
export const votingApi = {
  castVote: (meetingId: string, data: {
    roleId: string
    voteType: number
    confidenceScore: number
    reasoning?: string
    riskDescription?: string
    targetMessageId?: string
  }) => api.post(`/votes/${meetingId}`, data),
  getVotes: (meetingId: string) => api.get(`/votes/${meetingId}`),
  getResult: (meetingId: string) => api.get(`/votes/${meetingId}/result`),
  getVoteById: (meetingId: string, voteId: string) => api.get(`/votes/${meetingId}/votes/${voteId}`),
  getConsensusDraft: (meetingId: string) => api.get(`/votes/${meetingId}/consensus-draft`),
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
