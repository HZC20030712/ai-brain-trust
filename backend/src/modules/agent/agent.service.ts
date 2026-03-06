import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateRoleTemplateDto, UpdateRoleTemplateDto, CreateMeetingRoleDto } from './dto/agent.dto';

@Injectable()
export class AgentService {
  constructor(private readonly prisma: PrismaService) {}

  // Role Template Methods
  async findAllTemplates(params: { roleType?: number; isSystem?: number }) {
    const where: any = {};
    if (params.roleType !== undefined) {
      where.roleType = params.roleType;
    }
    if (params.isSystem !== undefined) {
      where.isSystem = params.isSystem;
    }
    where.isActive = 1;

    const templates = await this.prisma.roleTemplate.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return templates.map((t) => this.transformTemplate(t));
  }

  async findTemplateById(templateId: string) {
    const id = this.parseTemplateId(templateId);
    const template = await this.prisma.roleTemplate.findUnique({
      where: { templateId: BigInt(id) },
    });

    if (!template) {
      throw new NotFoundException(`Role template ${templateId} not found`);
    }

    return this.transformTemplate(template);
  }

  async createTemplate(dto: CreateRoleTemplateDto) {
    const template = await this.prisma.roleTemplate.create({
      data: {
        roleName: dto.roleName,
        avatarUrl: dto.avatarUrl,
        personality: dto.personality,
        expertise: dto.expertise,
        values: dto.values,
        systemPrompt: dto.systemPrompt,
        defaultWeight: dto.defaultWeight || 1.0,
        roleType: dto.roleType || 0,
        isSystem: 0, // Custom role
        isActive: 1,
      },
    });

    return this.transformTemplate(template);
  }

  async updateTemplate(templateId: string, dto: UpdateRoleTemplateDto) {
    const id = this.parseTemplateId(templateId);
    const template = await this.prisma.roleTemplate.findUnique({
      where: { templateId: BigInt(id) },
    });

    if (!template) {
      throw new NotFoundException(`Role template ${templateId} not found`);
    }

    if (template.isSystem === 1) {
      throw new BadRequestException('Cannot modify system template');
    }

    const updated = await this.prisma.roleTemplate.update({
      where: { templateId: BigInt(id) },
      data: {
        roleName: dto.roleName ?? template.roleName,
        avatarUrl: dto.avatarUrl ?? template.avatarUrl,
        personality: dto.personality ?? template.personality,
        expertise: (dto.expertise ?? template.expertise) as any,
        values: dto.values ?? template.values,
        systemPrompt: dto.systemPrompt ?? template.systemPrompt,
        defaultWeight: dto.defaultWeight ?? template.defaultWeight,
      },
    });

    return this.transformTemplate(updated);
  }

  // Meeting Role Methods
  async addRoleToMeeting(meetingId: string, dto: CreateMeetingRoleDto) {
    const meetingNumId = this.parseMeetingId(meetingId);

    // Get template if provided
    let templateData: { templateId: bigint; roleName: string; avatarUrl: string | null; personality: string | null; expertise: unknown; values: string | null; systemPrompt: string; defaultWeight: number } | undefined;
    if (dto.templateId) {
      const templateIdNum = this.parseTemplateId(dto.templateId);
      const found = await this.prisma.roleTemplate.findUnique({
        where: { templateId: BigInt(templateIdNum) },
      });
      if (found) {
        templateData = found as typeof templateData;
      }
    }

    // Check if meeting already has a referee
    const existingRoles = await this.prisma.meetingRole.findMany({
      where: { meetingId: BigInt(meetingNumId) },
    });

    const roleType = dto.roleType || 0;
    // If adding a referee and one already exists, throw error
    if (roleType === 1 && existingRoles.some((r) => r.roleType === 1)) {
      throw new BadRequestException('Meeting already has a referee');
    }

    // Determine speak order
    const maxOrder = existingRoles.reduce((max, r) => Math.max(max, r.speakOrder), -1);

    const role = await this.prisma.meetingRole.create({
      data: {
        meetingId: BigInt(meetingNumId),
        templateId: templateData ? templateData.templateId : null,
        roleName: dto.roleName || (templateData ? templateData.roleName : 'Expert'),
        avatarUrl: dto.avatarUrl || templateData?.avatarUrl,
        personality: dto.personality || templateData?.personality,
        expertise: (dto.expertise || templateData?.expertise) as any,
        values: dto.values || templateData?.values,
        systemPrompt: dto.systemPrompt || templateData?.systemPrompt,
        roleType,
        weight: dto.weight || templateData?.defaultWeight || 1.0,
        isActive: 1,
        speakOrder: maxOrder + 1,
      },
    });

    return this.transformMeetingRole(role);
  }

  async findMeetingRoles(meetingId: string) {
    const id = this.parseMeetingId(meetingId);
    const roles = await this.prisma.meetingRole.findMany({
      where: { meetingId: BigInt(id), isActive: 1 },
      include: {
        template: {
          select: {
            roleName: true,
            expertise: true,
          },
        },
      },
    });

    return roles.map((r) => this.transformMeetingRole(r));
  }

  async removeRoleFromMeeting(meetingId: string, roleId: string) {
    const meetingNumId = this.parseMeetingId(meetingId);
    const roleNumId = this.parseRoleId(roleId);

    const role = await this.prisma.meetingRole.findFirst({
      where: {
        roleId: BigInt(roleNumId),
        meetingId: BigInt(meetingNumId),
      },
    });

    if (!role) {
      throw new NotFoundException(`Role ${roleId} not found in meeting ${meetingId}`);
    }

    await this.prisma.meetingRole.update({
      where: { roleId: BigInt(roleNumId) },
      data: { isActive: 0 },
    });

    return { success: true };
  }

  // Expert library (predefined roles)
  async getExpertLibrary() {
    const experts = await this.prisma.roleTemplate.findMany({
      where: { isSystem: 1, isActive: 1 },
      orderBy: { roleName: 'asc' },
    });

    return experts.map((e) => this.transformTemplate(e));
  }

  private parseTemplateId(id: string): number {
    const parsed = id.replace('role_', '').replace('template_', '');
    const num = parseInt(parsed, 10);
    if (isNaN(num)) throw new BadRequestException('Invalid template ID');
    return num;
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

  private transformTemplate(template: any) {
    return {
      id: `template_${template.templateId}`,
      roleName: template.roleName,
      avatarUrl: template.avatarUrl,
      personality: template.personality,
      expertise: template.expertise,
      values: template.values,
      systemPrompt: template.systemPrompt,
      defaultWeight: template.defaultWeight,
      roleType: this.getRoleTypeText(template.roleType),
      isSystem: template.isSystem === 1,
      createdAt: template.createdAt.toISOString(),
    };
  }

  private transformMeetingRole(role: any) {
    return {
      id: `role_${role.roleId}`,
      meetingId: `mt_${role.meetingId}`,
      templateId: role.templateId ? `template_${role.templateId}` : null,
      roleName: role.roleName,
      avatarUrl: role.avatarUrl,
      personality: role.personality,
      expertise: role.expertise,
      values: role.values,
      systemPrompt: role.systemPrompt,
      roleType: this.getRoleTypeText(role.roleType),
      reputationScore: role.reputationScore,
      weight: role.weight,
      isActive: role.isActive === 1,
      speakOrder: role.speakOrder,
      createdAt: role.createdAt.toISOString(),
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

  async muteRole(meetingId: string, roleId: string, muted: boolean, reason?: string, duration?: number) {
    const id = this.parseMeetingId(meetingId);
    const rId = this.parseRoleId(roleId);

    const role = await this.prisma.meetingRole.findFirst({
      where: {
        roleId: BigInt(rId),
        meetingId: BigInt(id),
      },
    });

    if (!role) {
      throw new NotFoundException(`Role ${roleId} not found in meeting ${meetingId}`);
    }

    const mutedUntil = muted && duration ? new Date(Date.now() + duration * 1000) : null;

    const updated = await this.prisma.meetingRole.update({
      where: { roleId: BigInt(rId) },
      data: {
        isMuted: muted ? 1 : 0,
        mutedUntil,
        muteReason: reason || null,
      } as any,
    });

    return {
      roleId: `role_${updated.roleId}`,
      isMuted: (updated as any).isMuted === 1,
      mutedUntil: (updated as any).mutedUntil,
      muteReason: (updated as any).muteReason,
    };
  }

  async updateMeetingRole(meetingId: string, roleId: string, dto: {
    roleName?: string;
    personality?: string;
    expertise?: unknown;
    systemPrompt?: string;
    weight?: number;
  }) {
    const id = this.parseMeetingId(meetingId);
    const rId = this.parseRoleId(roleId);

    const role = await this.prisma.meetingRole.findFirst({
      where: {
        roleId: BigInt(rId),
        meetingId: BigInt(id),
      },
    });

    if (!role) {
      throw new NotFoundException(`Role ${roleId} not found in meeting ${meetingId}`);
    }

    const updated = await this.prisma.meetingRole.update({
      where: { roleId: BigInt(rId) },
      data: {
        roleName: dto.roleName ?? role.roleName,
        personality: dto.personality ?? role.personality,
        expertise: (dto.expertise ?? role.expertise) as any,
        systemPrompt: dto.systemPrompt ?? role.systemPrompt,
        weight: dto.weight ?? role.weight,
      },
    });

    return this.transformMeetingRole(updated);
  }
}
