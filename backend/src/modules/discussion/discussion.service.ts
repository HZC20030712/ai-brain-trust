import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DiscussionService {
  constructor(private readonly prisma: PrismaService) {}

  async getMessages(meetingId: string, params: {
    branchId?: string;
    roundNumber?: number;
    page?: number;
    pageSize?: number;
  }) {
    const id = this.parseMeetingId(meetingId);
    const { branchId = 'main', roundNumber, page = 1, pageSize = 50 } = params;

    const where: any = {
      meetingId: BigInt(id),
      branchId,
      isDeleted: 0,
    };

    if (roundNumber !== undefined) {
      where.roundNumber = roundNumber;
    }

    const [total, messages] = await Promise.all([
      this.prisma.message.count({ where }),
      this.prisma.message.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'asc' },
        include: {
          role: {
            select: {
              roleId: true,
              roleName: true,
              avatarUrl: true,
              roleType: true,
            },
          },
        },
      }),
    ]);

    return {
      total,
      page,
      pageSize,
      items: messages.map((m) => this.transformMessage(m)),
    };
  }

  async createMessage(meetingId: string, data: {
    roleId?: string;
    content: string;
    thinkingContent?: string;
    messageType?: number;
    branchId?: string;
    parentId?: string;
  }) {
    const meetingNumId = this.parseMeetingId(meetingId);

    // Get current round
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(meetingNumId) },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    if (meeting.status !== 2) { // not running
      throw new BadRequestException('Meeting is not running');
    }

    const roleId = data.roleId ? BigInt(this.parseRoleId(data.roleId)) : null;
    const parentId = data.parentId ? BigInt(this.parseMessageId(data.parentId)) : null;

    const message = await this.prisma.message.create({
      data: {
        meetingId: BigInt(meetingNumId),
        roleId,
        parentId,
        branchId: data.branchId || 'main',
        roundNumber: meeting.currentRound,
        messageType: data.messageType || 0,
        content: data.content,
        thinkingContent: data.thinkingContent,
        confidenceScore: null,
      },
      include: {
        role: {
          select: {
            roleId: true,
            roleName: true,
            avatarUrl: true,
            roleType: true,
          },
        },
      },
    });

    // Log event
    await this.prisma.meetingEvent.create({
      data: {
        meetingId: BigInt(meetingNumId),
        eventType: 'MESSAGE_SENT',
        eventData: {
          messageId: message.messageId.toString(),
          roleId: data.roleId,
        },
      },
    });

    return this.transformMessage(message);
  }

  async updateMessage(messageId: string, content: string) {
    const id = this.parseMessageId(messageId);
    const message = await this.prisma.message.findUnique({
      where: { messageId: BigInt(id) },
    });

    if (!message) {
      throw new NotFoundException(`Message ${messageId} not found`);
    }

    const updated = await this.prisma.message.update({
      where: { messageId: BigInt(id) },
      data: {
        content,
        isEdited: 1,
      },
      include: {
        role: {
          select: {
            roleId: true,
            roleName: true,
            avatarUrl: true,
            roleType: true,
          },
        },
      },
    });

    return this.transformMessage(updated);
  }

  async deleteMessage(messageId: string) {
    const id = this.parseMessageId(messageId);
    const message = await this.prisma.message.findUnique({
      where: { messageId: BigInt(id) },
    });

    if (!message) {
      throw new NotFoundException(`Message ${messageId} not found`);
    }

    await this.prisma.message.delete({
      where: { messageId: BigInt(id) },
    });

    return { success: true, messageId };
  }

  async addReaction(messageId: string, roleId: string, reaction: string) {
    const msgId = this.parseMessageId(messageId);
    const message = await this.prisma.message.findUnique({
      where: { messageId: BigInt(msgId) },
    });

    if (!message) {
      throw new NotFoundException(`Message ${messageId} not found`);
    }

    // Get current reactions
    const currentReactions = (message as any).reactions as Record<string, string[]> || {};

    // Add reaction
    if (!currentReactions[reaction]) {
      currentReactions[reaction] = [];
    }
    if (!currentReactions[reaction].includes(roleId)) {
      currentReactions[reaction].push(roleId);
    }

    await this.prisma.message.update({
      where: { messageId: BigInt(msgId) },
      data: { reactions: currentReactions as any },
    });

    return { success: true, reactions: currentReactions };
  }

  async getConsensus(meetingId: string) {
    const id = this.parseMeetingId(meetingId);

    // Get all votes for this meeting
    const votes = await this.prisma.vote.findMany({
      where: { meetingId: BigInt(id) },
      include: {
        role: {
          select: {
            roleId: true,
            roleName: true,
            roleType: true,
          },
        },
      },
    });

    if (votes.length === 0) {
      return {
        overallScore: 0,
        dimensionScores: {
          goal: 0,
          approach: 0,
          risk: 0,
          timeline: 0,
          budget: 0,
        },
        agentAlignments: [],
        lastUpdated: new Date().toISOString(),
      };
    }

    // Calculate overall score
    const totalScore = votes.reduce((sum, v) => sum + (v.confidenceScore || 0), 0);
    const overallScore = Math.round(totalScore / votes.length);

    // Calculate agent alignments (simplified)
    const agentScores: Record<string, number[]> = {};
    votes.forEach((v) => {
      const roleId = v.role.roleId.toString();
      if (!agentScores[roleId]) {
        agentScores[roleId] = [];
      }
      agentScores[roleId].push(v.confidenceScore || 0);
    });

    const agentAlignments = Object.entries(agentScores).map(([roleId, scores]) => ({
      roleId,
      averageScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    }));

    return {
      overallScore,
      dimensionScores: {
        goal: overallScore, // Placeholder
        approach: overallScore,
        risk: overallScore,
        timeline: overallScore,
        budget: overallScore,
      },
      agentAlignments,
      lastUpdated: new Date().toISOString(),
    };
  }

  private parseMeetingId(id: string): number {
    const parsed = id.replace('mt_', '');
    const num = parseInt(parsed, 10);
    if (isNaN(num)) throw new BadRequestException('Invalid meeting ID');
    return num;
  }

  private parseRoleId(id: string): number {
    const parsed = id.replace('role_', '');
    const num = parseInt(parsed, 10);
    if (isNaN(num)) throw new BadRequestException('Invalid role ID');
    return num;
  }

  private parseMessageId(id: string): number {
    const parsed = id.replace('msg_', '');
    const num = parseInt(parsed, 10);
    if (isNaN(num)) throw new BadRequestException('Invalid message ID');
    return num;
  }

  private transformMessage(message: any) {
    return {
      id: `msg_${message.messageId}`,
      meetingId: `mt_${message.meetingId}`,
      roleId: message.role ? `role_${message.role.roleId}` : null,
      role: message.role ? {
        id: `role_${message.role.roleId}`,
        name: message.role.roleName,
        avatarUrl: message.role.avatarUrl,
        roleType: this.getRoleTypeText(message.role.roleType),
      } : null,
      parentId: message.parentId ? `msg_${message.parentId}` : null,
      branchId: message.branchId,
      roundNumber: message.roundNumber,
      messageType: this.getMessageTypeText(message.messageType),
      content: message.content,
      thinkingContent: message.thinkingContent,
      confidenceScore: message.confidenceScore,
      isEdited: message.isEdited === 1,
      createdAt: message.createdAt.toISOString(),
    };
  }

  private getRoleTypeText(type: number): string {
    const types: Record<number, string> = {
      0: 'expert',
      1: 'referee',
      2: 'shadow',
      3: 'fact_checker',
    };
    return types[type] || 'expert';
  }

  private getMessageTypeText(type: number): string {
    const types: Record<number, string> = {
      0: 'speech',
      1: 'summary',
      2: 'vote',
      3: 'system',
      4: 'branch_marker',
    };
    return types[type] || 'speech';
  }
}
