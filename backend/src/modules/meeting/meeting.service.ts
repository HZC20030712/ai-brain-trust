import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMeetingDto, UpdateMeetingDto, UpdateMeetingStatusDto, CreateBranchDto } from './dto/meeting.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class MeetingService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateMeetingDto) {
    const meeting = await this.prisma.meeting.create({
      data: {
        userId: BigInt(userId),
        title: dto.title,
        topic: dto.topic,
        requirements: dto.requirements,
        budgetLimit: dto.budgetLimit ? new Prisma.Decimal(dto.budgetLimit) : null,
        deadline: dto.deadline ? new Date(dto.deadline) : null,
        techStack: dto.techStack,
        maxRounds: dto.maxRounds || 10,
        status: 0, // init
        config: {
          autoSummaryInterval: dto.settings?.autoSummaryInterval || 5,
          enableFactCheck: dto.settings?.enableFactCheck ?? true,
          allowPrivateMsg: dto.settings?.allowPrivateMsg ?? true,
          consensusThreshold: dto.settings?.consensusThreshold || 0.7,
        },
      },
      include: {
        user: {
          select: {
            userId: true,
            username: true,
            avatarUrl: true,
          },
        },
      },
    });

    // Log event
    await this.logEvent(Number(meeting.meetingId), 'MEETING_CREATED', { title: meeting.title });

    return this.transformMeeting(meeting);
  }

  async findAll(params: {
    status?: number;
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const { status, page = 1, pageSize = 20, sortBy = 'createdAt', sortOrder = 'desc' } = params;

    const where: any = {};
    if (status !== undefined) {
      where.status = status;
    }

    const [total, items] = await Promise.all([
      this.prisma.meeting.count({ where }),
      this.prisma.meeting.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { [sortBy]: sortOrder },
        include: {
          user: {
            select: {
              userId: true,
              username: true,
              avatarUrl: true,
            },
          },
          _count: {
            select: {
              roles: true,
              messages: true,
            },
          },
        },
      }),
    ]);

    return {
      total,
      page,
      pageSize,
      items: items.map((m) => ({
        id: `mt_${m.meetingId}`,
        title: m.title,
        topic: m.topic,
        status: this.getStatusText(m.status),
        currentRound: m.currentRound,
        maxRounds: m.maxRounds,
        branchId: m.branchName || 'main',
        createdBy: m.user.username,
        createdAt: m.createdAt.toISOString(),
        roleCount: m._count.roles,
      })),
    };
  }

  async findById(meetingId: string) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
      include: {
        user: {
          select: {
            userId: true,
            username: true,
            avatarUrl: true,
          },
        },
        roles: {
          where: { isActive: 1 },
          include: {
            template: {
              select: {
                roleName: true,
                expertise: true,
              },
            },
          },
        },
        _count: {
          select: {
            messages: true,
            votes: true,
          },
        },
      },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    // Get branches
    const branches = await this.prisma.meeting.findMany({
      where: {
        OR: [
          { meetingId: BigInt(id) },
          { forkFrom: BigInt(id) },
        ],
      },
      select: {
        meetingId: true,
        branchName: true,
        forkFrom: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    // Calculate consensus score (placeholder)
    const consensusScore = await this.calculateConsensusScore(id);

    return {
      id: `mt_${meeting.meetingId}`,
      title: meeting.title,
      topic: meeting.topic,
      requirements: meeting.requirements,
      constraints: this.extractConstraints(meeting),
      status: this.getStatusText(meeting.status),
      currentRound: meeting.currentRound,
      maxRounds: meeting.maxRounds,
      branchId: meeting.branchName || 'main',
      createdBy: meeting.user.username,
      createdAt: meeting.createdAt.toISOString(),
      updatedAt: meeting.updatedAt.toISOString(),
      endedAt: meeting.archivedAt?.toISOString() || null,
      roleIds: meeting.roles.map((r) => `role_${r.roleId}`),
      settings: meeting.config as any,
      branches: branches.map((b) => ({
        id: b.branchName || 'main',
        name: b.branchName || '主线',
        parentId: b.forkFrom ? `mt_${b.forkFrom}` : null,
        forkedFromMessage: null,
        createdAt: b.createdAt.toISOString(),
      })),
      statistics: {
        totalMessages: meeting._count.messages,
        totalRounds: meeting.currentRound,
        activeRoles: meeting.roles.length,
        consensusScore,
      },
    };
  }

  async update(meetingId: string, userId: number, dto: UpdateMeetingDto) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    // Only allow editing in preparing status
    if (meeting.status !== 0 && meeting.status !== 1) {
      throw new BadRequestException('Can only edit meeting in preparing status');
    }

    const updated = await this.prisma.meeting.update({
      where: { meetingId: BigInt(id) },
      data: {
        title: dto.title ?? meeting.title,
        topic: dto.topic ?? meeting.topic,
        requirements: dto.requirements ?? meeting.requirements,
        budgetLimit: dto.budgetLimit ? new Prisma.Decimal(dto.budgetLimit) : meeting.budgetLimit,
        techStack: (dto.techStack ?? meeting.techStack) as any,
        maxRounds: dto.maxRounds ?? meeting.maxRounds,
        config: (dto.settings ? {
          autoSummaryInterval: dto.settings.autoSummaryInterval || 5,
          enableFactCheck: dto.settings.enableFactCheck ?? true,
          allowPrivateMsg: dto.settings.allowPrivateMsg ?? true,
          consensusThreshold: dto.settings.consensusThreshold || 0.7,
        } : meeting.config) as any,
      },
    });

    await this.logEvent(id, 'MEETING_UPDATED', { title: updated.title });

    return this.transformMeeting(updated);
  }

  async updateStatus(meetingId: string, dto: UpdateMeetingStatusDto) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    // Validate status transition
    const validTransitions: Record<number, number[]> = {
      0: [1], // preparing -> running
      1: [2, 3], // running -> paused or completed
      2: [1], // paused -> running
      3: [4], // completed -> archived
    };

    const targetStatus = this.getStatusNumber(dto.status);
    if (!validTransitions[meeting.status]?.includes(targetStatus)) {
      throw new BadRequestException(`Invalid status transition from ${meeting.status} to ${targetStatus}`);
    }

    const updated = await this.prisma.meeting.update({
      where: { meetingId: BigInt(id) },
      data: {
        status: targetStatus,
        archivedAt: targetStatus === 5 ? new Date() : null,
      },
    });

    await this.logEvent(id, 'STATUS_CHANGED', {
      from: meeting.status,
      to: targetStatus,
      reason: dto.reason,
    });

    return {
      id: `mt_${updated.meetingId}`,
      status: this.getStatusText(updated.status),
    };
  }

  async endMeeting(meetingId: string, dto: { force?: boolean; finalSummary?: boolean }) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    const updated = await this.prisma.meeting.update({
      where: { meetingId: BigInt(id) },
      data: {
        status: 4, // completed
        archivedAt: new Date(),
      },
    });

    await this.logEvent(id, 'MEETING_ENDED', { force: dto.force || false });

    return {
      id: `mt_${updated.meetingId}`,
      status: this.getStatusText(updated.status),
      endedAt: updated.archivedAt?.toISOString(),
    };
  }

  async createBranch(meetingId: string, dto: CreateBranchDto) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    const branchId = `branch_${uuidv4().slice(0, 8)}`;

    // Create a new meeting as a branch (fork)
    const branch = await this.prisma.meeting.create({
      data: {
        userId: meeting.userId,
        title: meeting.title,
        topic: meeting.topic,
        requirements: meeting.requirements,
        budgetLimit: meeting.budgetLimit,
        deadline: meeting.deadline,
        techStack: meeting.techStack as any,
        status: 1, // preparing
        currentRound: 0,
        maxRounds: meeting.maxRounds,
        forkFrom: BigInt(id),
        branchName: branchId,
        config: meeting.config as any,
      },
    });

    await this.logEvent(id, 'BRANCH_CREATED', {
      branchId,
      forkFromMessageId: dto.forkFromMessageId,
    });

    return {
      id: branchId,
      name: dto.name,
      parentId: `mt_${id}`,
      forkedFromMessage: dto.forkFromMessageId,
      description: dto.description,
      createdAt: branch.createdAt.toISOString(),
      meetingId: `mt_${branch.meetingId}`,
    };
  }

  async switchBranch(meetingId: string, branchId: string) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    await this.prisma.meeting.update({
      where: { meetingId: BigInt(id) },
      data: { branchName: branchId },
    });

    await this.logEvent(id, 'BRANCH_SWITCHED', { branchId });

    return { branchId };
  }

  private parseMeetingId(meetingId: string): number {
    const id = meetingId.replace('mt_', '');
    const parsed = parseInt(id, 10);
    if (isNaN(parsed)) {
      throw new BadRequestException('Invalid meeting ID format');
    }
    return parsed;
  }

  private getStatusNumber(status: string): number {
    const statusMap: Record<string, number> = {
      init: 0,
      preparing: 1,
      running: 2,
      paused: 3,
      completed: 4,
      archived: 5,
    };
    return statusMap[status.toLowerCase()] ?? parseInt(status, 10);
  }

  private getStatusText(status: number): string {
    const statusMap: Record<number, string> = {
      0: 'init',
      1: 'preparing',
      2: 'running',
      3: 'paused',
      4: 'completed',
      5: 'archived',
    };
    return statusMap[status] || 'unknown';
  }

  private extractConstraints(meeting: any): string[] {
    const constraints: string[] = [];
    if (meeting.budgetLimit) {
      constraints.push(`预算: ${meeting.budgetLimit}`);
    }
    if (meeting.deadline) {
      constraints.push(`截止时间: ${meeting.deadline.toISOString().split('T')[0]}`);
    }
    if (meeting.techStack) {
      constraints.push(`技术栈: ${(meeting.techStack as string[]).join(', ')}`);
    }
    return constraints;
  }

  private async calculateConsensusScore(meetingId: number): Promise<number> {
    // Placeholder: calculate based on votes
    const votes = await this.prisma.vote.findMany({
      where: { meetingId: BigInt(meetingId) },
    });

    if (votes.length === 0) return 0;

    const totalScore = votes.reduce((sum, v) => sum + (v.confidenceScore || 0), 0);
    return Math.round(totalScore / votes.length);
  }

  private async logEvent(meetingId: number, eventType: string, eventData: any) {
    await this.prisma.meetingEvent.create({
      data: {
        meetingId: BigInt(meetingId),
        eventType,
        eventData,
      },
    });
  }

  private transformMeeting(meeting: any) {
    return {
      id: `mt_${meeting.meetingId}`,
      title: meeting.title,
      topic: meeting.topic,
      requirements: meeting.requirements,
      constraints: this.extractConstraints(meeting),
      status: this.getStatusText(meeting.status),
      currentRound: meeting.currentRound,
      maxRounds: meeting.maxRounds,
      branchId: meeting.branchName || 'main',
      createdBy: meeting.user?.username || 'unknown',
      createdAt: meeting.createdAt.toISOString(),
      updatedAt: meeting.updatedAt.toISOString(),
      roleIds: [],
      settings: meeting.config,
    };
  }
}
