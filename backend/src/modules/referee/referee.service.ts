import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class RefereeService {
  constructor(private readonly prisma: PrismaService) {}

  async getTokenStatus(meetingId: string) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
      include: {
        roles: {
          where: { isActive: 1 },
          orderBy: { speakOrder: 'asc' },
        },
      },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    // Get active speaking token from events or memory
    // For now, return basic status
    const roles = meeting.roles.map((r) => ({
      id: `role_${r.roleId}`,
      name: r.roleName,
      avatarUrl: r.avatarUrl,
      roleType: this.getRoleTypeText(r.roleType),
      speakOrder: r.speakOrder,
      isActive: r.isActive === 1,
    }));

    return {
      meetingId: `mt_${meeting.meetingId}`,
      status: this.getStatusText(meeting.status),
      currentRound: meeting.currentRound,
      maxRounds: meeting.maxRounds,
      roles,
      currentSpeaker: null, // Would be tracked in memory/Redis in production
    };
  }

  async allocateToken(meetingId: string) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
      include: {
        roles: {
          where: { isActive: 1 },
          orderBy: { speakOrder: 'asc' },
        },
      },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    if (meeting.status !== 2) {
      throw new BadRequestException('Meeting is not running');
    }

    // Simple round-robin allocation
    const currentRound = meeting.currentRound;
    const rolesInRound = meeting.roles;

    if (rolesInRound.length === 0) {
      throw new BadRequestException('No active roles in meeting');
    }

    // Get last speaker from events
    const lastEvent = await this.prisma.meetingEvent.findFirst({
      where: {
        meetingId: BigInt(id),
        eventType: 'TOKEN_ALLOCATED',
      },
      orderBy: { createdAt: 'desc' },
    });

    let nextIndex = 0;
    if (lastEvent?.eventData && typeof lastEvent.eventData === 'object' && 'roleId' in lastEvent.eventData) {
      const lastRoleIndex = rolesInRound.findIndex(
        (r) => r.roleId.toString() === (lastEvent.eventData as { roleId: unknown }).roleId?.toString(),
      );
      nextIndex = (lastRoleIndex + 1) % rolesInRound.length;
    }

    const nextSpeaker = rolesInRound[nextIndex];

    // Log token allocation
    await this.prisma.meetingEvent.create({
      data: {
        meetingId: BigInt(id),
        eventType: 'TOKEN_ALLOCATED',
        eventData: {
          roleId: nextSpeaker.roleId.toString(),
          round: currentRound,
        },
      },
    });

    return {
      token: {
        holderId: `role_${nextSpeaker.roleId}`,
        holderName: nextSpeaker.roleName,
        grantedAt: new Date().toISOString(),
        round: currentRound,
      },
    };
  }

  async releaseToken(meetingId: string, roleId: string) {
    const id = this.parseMeetingId(meetingId);

    await this.prisma.meetingEvent.create({
      data: {
        meetingId: BigInt(id),
        eventType: 'TOKEN_RELEASED',
        eventData: {
          roleId: this.parseRoleId(roleId).toString(),
        },
      },
    });

    return { success: true };
  }

  async advanceRound(meetingId: string) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    if (meeting.currentRound >= meeting.maxRounds) {
      throw new BadRequestException('Maximum rounds reached');
    }

    const updated = await this.prisma.meeting.update({
      where: { meetingId: BigInt(id) },
      data: {
        currentRound: meeting.currentRound + 1,
      },
    });

    await this.prisma.meetingEvent.create({
      data: {
        meetingId: BigInt(id),
        eventType: 'ROUND_ADVANCED',
        eventData: {
          fromRound: meeting.currentRound,
          toRound: updated.currentRound,
        },
      },
    });

    return {
      currentRound: updated.currentRound,
      maxRounds: updated.maxRounds,
    };
  }

  async requestIntervention(meetingId: string, roleId: string, reason: string) {
    const id = this.parseMeetingId(meetingId);

    await this.prisma.meetingEvent.create({
      data: {
        meetingId: BigInt(id),
        eventType: 'INTERVENTION_REQUESTED',
        eventData: {
          roleId: this.parseRoleId(roleId).toString(),
          reason,
        },
      },
    });

    return { success: true, message: 'Intervention requested' };
  }

  async triggerSummary(meetingId: string) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    // Get messages for summary
    const messages = await this.prisma.message.findMany({
      where: { meetingId: BigInt(id) },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        role: {
          select: { roleId: true, roleName: true, roleType: true },
        },
      },
    });

    // Generate summary content
    const summaryContent = this.generateSummary(meeting, messages);

    // Create summary message (roleId is null for system messages)
    const summaryMessage = await this.prisma.message.create({
      data: {
        meetingId: BigInt(id),
        roleId: null, // System message
        content: summaryContent,
        messageType: 2, // summary type
        branchId: meeting.branchName || 'main',
        roundNumber: meeting.currentRound,
      },
    });

    await this.prisma.meetingEvent.create({
      data: {
        meetingId: BigInt(id),
        eventType: 'SUMMARY_TRIGGERED',
        eventData: { round: meeting.currentRound },
      },
    });

    return {
      summaryId: `msg_${summaryMessage.messageId}`,
      content: summaryContent,
      round: meeting.currentRound,
    };
  }

  private generateSummary(meeting: any, messages: any[]): string {
    const round = meeting.currentRound;
    const totalMessages = messages.length;

    // Extract key points from messages
    const keyPoints = messages
      .filter(m => m.messageType === 0) // speech type
      .slice(0, 5)
      .map(m => `- ${m.content.substring(0, 100)}...`);

    return `## 阶段总结（第${round}轮）

### 会议信息
- 主题: ${meeting.topic}
- 当前轮次: ${round}/${meeting.maxRounds}
- 消息总数: ${totalMessages}

### 主要观点
${keyPoints.join('\n') || '暂无观点'}

### 待解决问题
1. 继续讨论中...

---
*由裁判系统自动生成*`;
  }

  async forceConverge(meetingId: string, reason: string) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    // Get all votes
    const votes = await this.prisma.vote.findMany({
      where: { meetingId: BigInt(id) },
    });

    // Calculate consensus
    const totalScore = votes.reduce((sum, v) => sum + (v.confidenceScore || 0), 0);
    const avgScore = votes.length > 0 ? totalScore / votes.length : 0;

    // Create convergence message
    const convergeMessage = await this.prisma.message.create({
      data: {
        meetingId: BigInt(id),
        roleId: null,
        content: `## 共识达成

基于投票结果，平均置信度: ${Math.round(avgScore)}%

### 决策
经过讨论，已达成共识。

### 原因
${reason}

---
*由裁判系统强制收敛*`,
        messageType: 3, // convergence type
        branchId: meeting.branchName || 'main',
        roundNumber: meeting.currentRound,
      },
    });

    await this.prisma.meetingEvent.create({
      data: {
        meetingId: BigInt(id),
        eventType: 'FORCE_CONVERGED',
        eventData: { reason, avgScore },
      },
    });

    // Update meeting status to completed
    await this.prisma.meeting.update({
      where: { meetingId: BigInt(id) },
      data: { status: 4 }, // completed
    });

    return {
      success: true,
      consensusScore: Math.round(avgScore),
      convergedAt: new Date().toISOString(),
    };
  }

  async sendBackForReview(meetingId: string, reason: string) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    // Create review request message
    const reviewMessage = await this.prisma.message.create({
      data: {
        meetingId: BigInt(id),
        roleId: null,
        content: `## 打回重审

### 原因
${reason}

### 要求
请重新讨论并给出更详细的方案。

---
*由裁判系统打回重审*`,
        messageType: 4, // review type
        branchId: meeting.branchName || 'main',
        roundNumber: meeting.currentRound,
      },
    });

    await this.prisma.meetingEvent.create({
      data: {
        meetingId: BigInt(id),
        eventType: 'SENT_BACK_FOR_REVIEW',
        eventData: { reason },
      },
    });

    return {
      success: true,
      messageId: `msg_${reviewMessage.messageId}`,
      reason,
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

  private getRoleTypeText(type: number): string {
    const types: Record<number, string> = { 0: 'expert', 1: 'referee', 2: 'shadow', 3: 'fact_checker' };
    return types[type] || 'expert';
  }

  private getStatusText(status: number): string {
    const statuses: Record<number, string> = { 0: 'init', 1: 'preparing', 2: 'running', 3: 'paused', 4: 'completed', 5: 'archived' };
    return statuses[status] || 'unknown';
  }
}
