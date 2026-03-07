import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { WebsocketGateway } from '../../websocket/websocket.gateway';
import {
  AgentConfig,
  AgentRoleType,
  DiscussionContext,
  AgentResponse,
  ChatMessage,
} from './types';

/**
 * AI Orchestrator - LLM编排调度器
 * 负责协调多Agent讨论、管理记忆、生成响应
 */
@Injectable()
export class OrchestratorService {
  private readonly logger = new Logger(OrchestratorService.name);
  private readonly config: {
    openaiApiKey?: string;
    anthropicApiKey?: string;
    defaultModel: string;
    temperature: number;
    maxTokens: number;
  };

  constructor(
    private readonly prisma: PrismaService,
    private readonly wsGateway: WebsocketGateway,
    private readonly configService: ConfigService,
  ) {
    this.config = {
      openaiApiKey: this.configService.get('OPENAI_API_KEY'),
      anthropicApiKey: this.configService.get('ANTHROPIC_API_KEY'),
      defaultModel: this.configService.get('LLM_MODEL') || 'gpt-4',
      temperature: this.configService.get('LLM_TEMPERATURE') || 0.7,
      maxTokens: this.configService.get('LLM_MAX_TOKENS') || 2000,
    };
  }

  /**
   * 为指定Agent生成响应
   */
  async generateResponse(
    agent: AgentConfig,
    context: DiscussionContext,
    userInput?: string,
  ): Promise<AgentResponse> {
    this.logger.log(`Generating response for agent ${agent.roleName}`);

    // 1. 构建系统提示词
    const systemPrompt = this.buildSystemPrompt(agent, context);

    // 2. 构建上下文消息
    const messages = await this.buildContextMessages(agent, context, userInput);

    // 3. 调用LLM生成响应
    const response = await this.callLLM(systemPrompt, messages);

    // 4. 解析响应
    const parsedResponse = this.parseResponse(response, agent);

    // 5. 广播响应到会议
    this.wsGateway.broadcastToMeeting(
      String(context.meetingId),
      'agentResponse',
      {
        agentId: agent.id,
        roleId: String(agent.roleId),
        content: parsedResponse.content,
        thinking: parsedResponse.thinking,
        confidenceScore: parsedResponse.confidenceScore,
        timestamp: new Date().toISOString(),
      },
    );

    return parsedResponse;
  }

  /**
   * 构建Agent系统提示词
   */
  private buildSystemPrompt(agent: AgentConfig, context: DiscussionContext): string {
    const roleDescriptions: Record<AgentRoleType, string> = {
      [AgentRoleType.EXPERT]: '你是领域专家，从专业角度提供意见',
      [AgentRoleType.REFEREE]: '你是主裁判，负责协调讨论、控制流程、分配发言权柄',
      [AgentRoleType.SHADOW]: '你是影子挑战者，负责质疑多数意见、识别潜在风险',
      [AgentRoleType.FACT_CHECKER]: '你是事实检查员，负责验证陈述的准确性',
    };

    let prompt = `# 角色信息

## 角色名称
${agent.roleName}

## 角色类型
${roleDescriptions[agent.roleType]}

## 性格特征
${agent.personality || '专业、客观、理性'}

## 价值观
${agent.values || '追求真理、注重实效'}

## 专业领域
${agent.expertise?.join(', ') || '通用领域'}

## 系统提示词
${agent.systemPrompt}

# 会议信息

## 会议主题
${context.topic}

## 当前轮次
${context.currentRound} / ${context.maxRounds}

## 分支
${context.branchId}

`;

    // 添加裁判特殊指令
    if (agent.roleType === AgentRoleType.REFEREE) {
      prompt += `
## 裁判职责
- 管理发言权柄，确保每个Agent有机会发言
- 识别共识，推动讨论进展
- 在必要时触发总结或收敛
- 促进建设性讨论，避免无意义争论
`;
    }

    // 添加影子挑战者特殊指令
    if (agent.roleType === AgentRoleType.SHADOW) {
      prompt += `
## 影子挑战者职责
- 当共识度超过80%时，主动提出质疑
- 关注潜在风险和被忽视的因素
- 提出建设性的替代方案
- 提不出概率小于1%的极端事件
- 必须附带量化损失评估
`;
    }

    return prompt;
  }

  /**
   * 构建上下文消息
   */
  private async buildContextMessages(
    agent: AgentConfig,
    context: DiscussionContext,
    userInput?: string,
  ): Promise<ChatMessage[]> {
    const messages: ChatMessage[] = [];

    // 获取最近的公共消息
    const recentMessages = await this.prisma.message.findMany({
      where: {
        meetingId: BigInt(context.meetingId),
        branchId: context.branchId,
        isDeleted: 0,
        messageType: { in: [0, 1, 3] }, // 发言、总结、系统消息
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    // 添加公共对话历史
    for (const msg of recentMessages.reverse()) {
      const role = msg.roleId ? await this.prisma.meetingRole.findUnique({
        where: { roleId: msg.roleId },
      }) : null;

      messages.push({
        role: 'user',
        content: `${role?.roleName || 'Unknown'}: ${msg.content}`,
      });
    }

    // 添加当前用户输入
    if (userInput) {
      messages.push({
        role: 'user',
        content: userInput,
      });
    }

    return messages;
  }

  /**
   * 调用LLM生成响应
   * 这里使用占位实现，实际需要集成OpenAI/Claude API
   */
  private async callLLM(
    systemPrompt: string,
    messages: ChatMessage[],
  ): Promise<string> {
    // 占位实现：模拟LLM响应
    // 实际生产环境中应该调用OpenAI/Claude API

    this.logger.log('Calling LLM (placeholder implementation)');

    // 检查是否配置了API密钥
    if (!this.config.openaiApiKey && !this.config.anthropicApiKey) {
      // 返回模拟响应
      return this.generateMockResponse(systemPrompt, messages);
    }

    // TODO: 集成实际的LLM API调用
    // 示例使用OpenAI:
    // const openai = new OpenAI({ apiKey: this.config.openaiApiKey });
    // const response = await openai.chat.completions.create({
    //   model: this.config.defaultModel,
    //   messages: [{ role: 'system', content: systemPrompt }, ...messages],
    //   temperature: this.config.temperature,
    //   max_tokens: this.config.maxTokens,
    // });

    return this.generateMockResponse(systemPrompt, messages);
  }

  /**
   * 生成模拟响应 (开发/测试用)
   */
  private generateMockResponse(systemPrompt: string, messages: ChatMessage[]): string {
    // 提取角色信息
    const roleMatch = systemPrompt.match(/## 角色名称\n([^\n]+)/);
    const roleName = roleMatch ? roleMatch[1] : '专家';

    // 提取角色类型
    let response = '';
    if (systemPrompt.includes('主裁判')) {
      response = `作为主裁判，我认为当前的讨论进展良好。各位专家已经充分发表了意见，我建议进入下一轮讨论或者进行阶段性总结。`;
    } else if (systemPrompt.includes('影子挑战者')) {
      response = `我注意到大家似乎达成了共识，但我想提出一个潜在的风险点：在实施方案时，可能需要考虑技术债务的问题。建议在后续讨论中关注这一点。`;
    } else if (systemPrompt.includes('事实检查员')) {
      response = `我注意到之前的讨论中提到了一些数据和统计信息。这些陈述需要进一步验证来源可靠性。`;
    } else {
      // 普通专家响应
      const lastMessage = messages[messages.length - 1];
      const topic = systemPrompt.match(/## 会议主题\n([^\n]+)/)?.[1] || '讨论主题';

      response = `关于${topic}，从技术角度来看，有几个关键点需要考虑：
1. 方案的可扩展性和维护性
2. 成本效益分析
3. 实施风险评估

综合考虑，我建议采用渐进式的实施方案，这样可以降低风险并保持灵活性。`;
    }

    return JSON.stringify({
      content: response,
      thinking: '这是内部思考过程（对用户不可见）',
      confidenceScore: 75,
    });
  }

  /**
   * 解析LLM响应
   */
  private parseResponse(response: string, agent: AgentConfig): AgentResponse {
    try {
      const parsed = JSON.parse(response);
      return {
        agentId: agent.id,
        content: parsed.content || response,
        thinking: parsed.thinking,
        confidenceScore: parsed.confidenceScore || 70,
      };
    } catch {
      return {
        agentId: agent.id,
        content: response,
        confidenceScore: 70,
      };
    }
  }

  /**
   * 触发多Agent讨论轮次
   */
  async triggerDiscussionRound(meetingId: string): Promise<{
    responses: AgentResponse[];
  }> {
    this.logger.log(`Triggering discussion round for meeting ${meetingId}`);

    // 获取会议信息
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(meetingId) },
    });

    if (!meeting) {
      throw new Error('Meeting not found');
    }

    // 获取活跃的Agent
    const agents = await this.prisma.meetingRole.findMany({
      where: {
        meetingId: BigInt(meetingId),
        isActive: 1,
        isMuted: 0,
      },
    });

    const responses: AgentResponse[] = [];
    const context: DiscussionContext = {
      meetingId,
      topic: meeting.topic || '',
      requirements: meeting.requirements || undefined,
      currentRound: meeting.currentRound,
      maxRounds: meeting.maxRounds,
      branchId: meeting.branchName || 'main',
      activeAgents: agents.map((a) => ({
        id: String(a.roleId),
        roleId: a.roleId,
        meetingId: a.meetingId,
        roleName: a.roleName,
        roleType: a.roleType as AgentRoleType,
        personality: a.personality || '',
        expertise: (a.expertise as string[]) || [],
        values: a.values || '',
        systemPrompt: a.systemPrompt || '',
      })),
      recentMessages: [],
    };

    // 为每个Agent生成响应
    for (const agent of agents) {
      const agentConfig: AgentConfig = {
        id: String(agent.roleId),
        roleId: agent.roleId,
        meetingId: agent.meetingId,
        roleName: agent.roleName,
        roleType: agent.roleType as AgentRoleType,
        personality: agent.personality || '',
        expertise: (agent.expertise as string[]) || [],
        values: agent.values || '',
        systemPrompt: agent.systemPrompt || '',
      };

      try {
        const response = await this.generateResponse(agentConfig, context);
        responses.push(response);

        // 保存消息到数据库
        await this.prisma.message.create({
          data: {
            meetingId: BigInt(meetingId),
            roleId: agent.roleId,
            content: response.content,
            thinkingContent: response.thinking,
            confidenceScore: response.confidenceScore,
            messageType: 0, // speech
            branchId: meeting.branchName || 'main',
            roundNumber: meeting.currentRound,
          },
        });
      } catch (error) {
        this.logger.error(`Error generating response for agent ${agent.roleName}:`, error);
      }
    }

    return { responses };
  }

  /**
   * 生成会议总结
   */
  async generateSummary(meetingId: string): Promise<string> {
    this.logger.log(`Generating summary for meeting ${meetingId}`);

    const messages = await this.prisma.message.findMany({
      where: {
        meetingId: BigInt(meetingId),
        isDeleted: 0,
      },
      orderBy: { createdAt: 'asc' },
    });

    // 提取所有发言内容
    const allContent = messages.map((m) => m.content).join('\n\n');

    // 生成总结提示词
    const summaryPrompt = `# 任务
请总结以下会议讨论的要点：

## 讨论内容
${allContent}

## 输出格式
请用Markdown格式输出总结，包括：
1. 讨论主题
2. 主要观点（按Agent分类）
3. 达成的共识
4. 存在的分歧
5. 建议的下一步行动
`;

    // 使用mock实现
    const response = await this.callLLM(summaryPrompt, []);

    try {
      const parsed = JSON.parse(response);
      return parsed.content || response;
    } catch {
      return response;
    }
  }
}
