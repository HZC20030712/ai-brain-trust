import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { WebsocketGateway } from '../../websocket/websocket.gateway';

export interface FactCheckResult {
  statement: string;
  result: 'verified' | 'disputed' | 'unverified' | 'false';
  confidenceScore: number;
  sources: { name: string; url?: string; snippet?: string }[];
  explanation?: string;
  relatedFacts?: string[];
}

@Injectable()
export class FactCheckService {
  private readonly logger = new Logger(FactCheckService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly wsGateway: WebsocketGateway,
  ) {}

  /**
   * 对消息中的陈述进行事实检查
   */
  async checkMessage(messageId: string, meetingId: string): Promise<FactCheckResult> {
    const message = await this.prisma.message.findUnique({
      where: { messageId: BigInt(messageId) },
    });

    if (!message) {
      throw new NotFoundException(`Message ${messageId} not found`);
    }

    // 提取陈述 (这里简化处理，实际应该使用NLP提取)
    const statements = this.extractStatements(message.content);

    const results: FactCheckResult[] = [];

    for (const statement of statements) {
      const result = await this.verifyStatement(statement);
      results.push(result);
    }

    // 计算总体置信度
    const overallScore = results.length > 0
      ? results.reduce((sum, r) => sum + r.confidenceScore, 0) / results.length
      : 50;

    // 通过WebSocket推送检查结果
    this.wsGateway.broadcastToMeeting(meetingId, 'factCheckComplete', {
      messageId,
      results,
      overallScore,
      timestamp: new Date().toISOString(),
    });

    return {
      statement: 'Overall message check',
      result: overallScore >= 70 ? 'verified' : overallScore >= 40 ? 'disputed' : 'unverified',
      confidenceScore: Math.round(overallScore),
      sources: [],
      explanation: `Checked ${statements.length} statements`,
    };
  }

  /**
   * 验证单个陈述
   */
  async verifyStatement(statement: string): Promise<FactCheckResult> {
    // 这里是简化的事实检查实现
    // 实际生产环境中应该:
    // 1. 使用搜索引擎API搜索相关信息
    // 2. 查询知识库
    // 3. 使用LLM进行推理验证

    // 模拟验证结果
    // 实际应该调用外部API进行验证
    const result = await this.performFactCheck(statement);

    return result;
  }

  /**
   * 执行实际的事实检查
   * 这里是占位实现，需要集成外部服务
   */
  private async performFactCheck(statement: string): Promise<FactCheckResult> {
    // 检查是否包含可验证的事实性陈述
    const hasNumbers = /\d+/.test(statement);
    const hasDates = /\d{4}[年-]\d{1,2}/.test(statement);
    const hasOrganizations = /(公司|机构|组织|部门)/.test(statement);

    // 简化逻辑：基于陈述特征给出置信度
    let confidenceScore = 50;
    let result: 'verified' | 'disputed' | 'unverified' | 'false' = 'unverified';

    if (hasNumbers && hasOrganizations) {
      // 统计数据需要更多来源验证
      confidenceScore = 45;
      result = 'unverified';
    } else if (hasDates) {
      // 日期陈述相对容易验证
      confidenceScore = 65;
      result = 'disputed';
    } else if (statement.includes('应该') || statement.includes('可能')) {
      // 观点性陈述
      confidenceScore = 30;
      result = 'unverified';
    }

    // 返回占位结果
    // 实际应该集成搜索引擎和知识库API
    return {
      statement,
      result,
      confidenceScore,
      sources: [
        {
          name: 'Manual Verification Required',
          snippet: 'This statement requires manual verification',
        },
      ],
      explanation: 'Automated fact-check placeholder. Integration with search APIs needed.',
    };
  }

  /**
   * 从消息内容中提取需要验证的陈述
   */
  private extractStatements(content: string): string[] {
    // 简化实现：按句号分割
    // 实际应该使用NLP进行更智能的提取
    const sentences = content
      .split(/[。！？\n]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 10); // 只保留长度大于10的句子

    // 返回需要验证的关键陈述
    return sentences.filter((s) => {
      // 过滤包含具体事实信息的句子
      return (
        /\d+[年月日%]/.test(s) || // 包含数字或日期
        /(公司|机构|组织|产品|技术)/.test(s) || // 包含组织
        /研究|调查|报告|数据显示/.test(s) // 包含引用
      );
    });
  }

  /**
   * 批量检查会议中的所有消息
   */
  async checkMeeting(meetingId: string): Promise<{
    totalMessages: number;
    checkedMessages: number;
    results: FactCheckResult[];
  }> {
    const messages = await this.prisma.message.findMany({
      where: {
        meetingId: BigInt(meetingId),
        messageType: 0, // 只检查发言类型的消息
        isDeleted: 0,
      },
    });

    const results: FactCheckResult[] = [];

    for (const message of messages) {
      const statements = this.extractStatements(message.content);
      for (const statement of statements) {
        const result = await this.verifyStatement(statement);
        results.push(result);
      }
    }

    return {
      totalMessages: messages.length,
      checkedMessages: results.length,
      results,
    };
  }

  /**
   * 获取事实检查状态
   */
  async getFactCheckStatus(meetingId: string): Promise<{
    enabled: boolean;
    lastChecked?: string;
    totalChecks: number;
  }> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(meetingId) },
      select: { config: true },
    });

    const config = meeting?.config as { enableFactCheck?: boolean } | null;
    const enabled = config?.enableFactCheck ?? true;

    // 统计已检查的消息数量 (简化实现)
    const totalChecks = 0; // 需要额外的表来跟踪检查历史

    return {
      enabled,
      totalChecks,
    };
  }
}
