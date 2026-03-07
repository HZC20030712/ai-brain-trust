// AI Agent Types and Interfaces

export interface AgentConfig {
  id: string;
  roleId: bigint;
  meetingId: bigint;
  roleName: string;
  roleType: AgentRoleType;
  personality: string;
  expertise: string[];
  values: string;
  systemPrompt: string;
  modelConfig?: ModelConfig;
}

export enum AgentRoleType {
  EXPERT = 0,           // 领域专家
  REFEREE = 1,           // 主裁判
  SHADOW = 2,            // 影子挑战者
  FACT_CHECKER = 3,       // 事实检查员
}

export interface ModelConfig {
  provider: 'openai' | 'anthropic' | 'custom';
  model: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AgentResponse {
  agentId: string;
  content: string;
  thinking?: string;
  confidenceScore: number;
  toolCalls?: ToolCall[];
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface DiscussionContext {
  meetingId: string;
  topic: string;
  requirements?: string;
  currentRound: number;
  maxRounds: number;
  branchId: string;
  activeAgents: AgentConfig[];
  recentMessages: ChatMessage[];
  consensusScore?: number;
}

export interface OrchestratorConfig {
  enableStreaming: boolean;
  enableThinking: boolean;
  maxRetries: number;
  timeout: number;
}

// Meeting settings interface
export interface MeetingSettings {
  autoSummaryInterval?: number;
  enableFactCheck?: boolean;
  allowPrivateMsg?: boolean;
  consensusThreshold?: number;
}
