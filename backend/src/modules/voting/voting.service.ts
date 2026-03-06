import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class VotingService {
  constructor(private readonly prisma: PrismaService) {}

  async createVote(meetingId: string, data: {
    roleId: string;
    targetMessageId?: string;
    voteType: number;
    confidenceScore: number;
    riskDescription?: string;
    reasoning?: string;
  }) {
    const id = this.parseMeetingId(meetingId);
    const roleIdNum = this.parseRoleId(data.roleId);

    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    // Check if role already voted
    const existingVote = await this.prisma.vote.findFirst({
      where: {
        meetingId: BigInt(id),
        roleId: BigInt(roleIdNum),
      },
    });

    if (existingVote) {
      throw new BadRequestException('Role has already voted');
    }

    const targetMessageId = data.targetMessageId
      ? BigInt(this.parseMessageId(data.targetMessageId))
      : null;

    const vote = await this.prisma.vote.create({
      data: {
        meetingId: BigInt(id),
        roleId: BigInt(roleIdNum),
        targetMessageId,
        voteType: data.voteType,
        confidenceScore: data.confidenceScore,
        riskDescription: data.riskDescription,
        reasoning: data.reasoning,
      },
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

    // Log event
    await this.prisma.meetingEvent.create({
      data: {
        meetingId: BigInt(id),
        eventType: 'VOTE_CAST',
        eventData: {
          roleId: data.roleId,
          voteType: data.voteType,
          confidenceScore: data.confidenceScore,
        },
      },
    });

    return this.transformVote(vote);
  }

  async getVoteResult(meetingId: string) {
    const id = this.parseMeetingId(meetingId);
    const votes = await this.prisma.vote.findMany({
      where: { meetingId: BigInt(id) },
      include: {
        role: {
          select: {
            roleId: true,
            roleName: true,
            roleType: true,
            weight: true,
          },
        },
      },
    });

    if (votes.length === 0) {
      return {
        averageScore: 0,
        medianScore: 0,
        consensusLevel: 'low',
        isPassed: false,
        isVetoed: false,
        requiresRevote: false,
        riskAnalysis: {
          totalRisks: 0,
          highRiskCount: 0,
          mediumRiskCount: 0,
        },
      };
    }

    // Calculate scores
    const scores = votes.map((v) => v.confidenceScore || 0);
    const averageScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const medianScore = this.calculateMedian(scores);

    // Check veto (>50% think there's risk)
    const riskVotes = votes.filter((v) => v.voteType === 3);
    const isVetoed = riskVotes.length > votes.length / 2;

    // Determine if passed (threshold 70)
    const threshold = 70;
    const isPassed = averageScore >= threshold && !isVetoed;
    const requiresRevote = averageScore < threshold;

    // Risk analysis
    const riskAnalysis = {
      totalRisks: riskVotes.length,
      highRiskCount: riskVotes.filter((v) => v.confidenceScore && v.confidenceScore < 50).length,
      mediumRiskCount: riskVotes.filter((v) => v.confidenceScore && v.confidenceScore >= 50 && v.confidenceScore < 70).length,
    };

    return {
      averageScore,
      medianScore,
      consensusLevel: averageScore >= 80 ? 'high' : averageScore >= 60 ? 'medium' : 'low',
      isPassed,
      isVetoed,
      vetoReason: isVetoed ? 'More than 50% of agents identified risks' : undefined,
      requiresRevote,
      riskAnalysis,
    };
  }

  async getVotes(meetingId: string) {
    const id = this.parseMeetingId(meetingId);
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

    return votes.map((v) => this.transformVote(v));
  }

  private parseMeetingId(id: string): number {
    const parsed = id.replace('mt_', '');
    const num = parseInt(parsed, 10);
    if (isNaN(num)) throw new BadRequestException('Invalid meeting ID');
    return num;
  }

  async getVoteById(meetingId: string, voteId: string) {
    const mId = this.parseMeetingId(meetingId);
    const vId = voteId.replace('vote_', '');
    const num = parseInt(vId, 10);

    const vote = await this.prisma.vote.findFirst({
      where: {
        voteId: BigInt(num),
        meetingId: BigInt(mId),
      },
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

    if (!vote) {
      throw new NotFoundException(`Vote ${voteId} not found`);
    }

    return this.transformVote(vote);
  }

  async getConsensusDraft(meetingId: string) {
    const id = this.parseMeetingId(meetingId);

    // Get all votes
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
        hasConsensus: false,
        draft: null,
        details: 'No votes yet',
      };
    }

    // Calculate average confidence
    const totalScore = votes.reduce((sum, v) => sum + (v.confidenceScore || 0), 0);
    const avgScore = totalScore / votes.length;

    // Determine consensus status
    const hasConsensus = avgScore >= 70;

    // Group votes by voteType
    const votesByType: Record<number, number> = {};
    votes.forEach(v => {
      votesByType[v.voteType] = (votesByType[v.voteType] || 0) + 1;
    });

    // Generate draft content
    const draft = {
      summary: hasConsensus
        ? '共识已达成：建议采用此方案'
        : '尚未达成共识，需要进一步讨论',
      averageScore: Math.round(avgScore),
      votesCount: votes.length,
      consensusLevel: avgScore >= 80 ? 'high' : avgScore >= 60 ? 'medium' : 'low',
      voteDistribution: votesByType,
      recommendations: this.generateRecommendations(votes),
    };

    return {
      hasConsensus,
      draft,
      lastUpdated: new Date().toISOString(),
    };
  }

  private generateRecommendations(votes: any[]): string[] {
    const recommendations: string[] = [];
    const lowScoreVotes = votes.filter(v => (v.confidenceScore || 0) < 60);

    if (lowScoreVotes.length > 0) {
      recommendations.push('部分成员置信度较低，建议进一步讨论');
    }

    const avgScore = votes.reduce((sum, v) => sum + (v.confidenceScore || 0), 0) / votes.length;
    if (avgScore < 70) {
      recommendations.push('当前共识度不足，建议增加讨论轮次');
    }

    if (recommendations.length === 0) {
      recommendations.push('方案已趋于成熟，可以进入决策阶段');
    }

    return recommendations;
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

  private calculateMedian(scores: number[]): number {
    const sorted = [...scores].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }

  private transformVote(vote: any) {
    return {
      id: `vote_${vote.voteId}`,
      meetingId: `mt_${vote.meetingId}`,
      roleId: `role_${vote.roleId}`,
      role: {
        id: `role_${vote.role.roleId}`,
        name: vote.role.roleName,
        roleType: this.getRoleTypeText(vote.role.roleType),
      },
      targetMessageId: vote.targetMessageId ? `msg_${vote.targetMessageId}` : null,
      voteType: this.getVoteTypeText(vote.voteType),
      confidenceScore: vote.confidenceScore,
      riskDescription: vote.riskDescription,
      reasoning: vote.reasoning,
      createdAt: vote.createdAt.toISOString(),
    };
  }

  private getRoleTypeText(type: number): string {
    const types: Record<number, string> = { 0: 'expert', 1: 'referee', 2: 'shadow', 3: 'fact_checker' };
    return types[type] || 'expert';
  }

  private getVoteTypeText(type: number): string {
    const types: Record<number, string> = { 1: 'approve', 2: 'reject', 3: 'risk' };
    return types[type] || 'unknown';
  }
}
