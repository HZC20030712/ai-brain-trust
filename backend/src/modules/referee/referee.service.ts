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
