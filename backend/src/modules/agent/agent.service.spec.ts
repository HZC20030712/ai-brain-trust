import { Test, TestingModule } from '@nestjs/testing';
import { AgentService } from './agent.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('AgentService', () => {
  let service: AgentService;
  let prisma: Partial<PrismaService>;

  const mockTemplate = {
    templateId: BigInt(1),
    roleName: 'CTO',
    avatarUrl: null,
    personality: 'Technical leader',
    expertise: ['Architecture', 'System Design'],
    values: 'Innovation',
    systemPrompt: 'You are a CTO...',
    defaultWeight: 1.0,
    roleType: 0,
    isSystem: 1,
    isActive: 1,
    createdAt: new Date(),
  };

  const mockMeetingRole = {
    roleId: BigInt(1),
    meetingId: BigInt(1),
    templateId: BigInt(1),
    roleName: 'CTO',
    avatarUrl: null,
    personality: 'Technical leader',
    expertise: ['Architecture'],
    values: 'Innovation',
    systemPrompt: 'You are a CTO...',
    roleType: 0,
    reputationScore: 100,
    weight: 1.0,
    isActive: 1,
    speakOrder: 0,
    createdAt: new Date(),
    template: {
      roleName: 'CTO',
      expertise: ['Architecture'],
    },
  };

  beforeEach(async () => {
    prisma = {
      roleTemplate: {
        findMany: jest.fn().mockResolvedValue([mockTemplate]),
        findUnique: jest.fn().mockResolvedValue(mockTemplate),
        create: jest.fn().mockResolvedValue(mockTemplate),
        update: jest.fn().mockResolvedValue(mockTemplate),
      },
      meetingRole: {
        findMany: jest.fn().mockResolvedValue([mockMeetingRole]),
        create: jest.fn().mockResolvedValue(mockMeetingRole),
        findFirst: jest.fn().mockResolvedValue(null),
        update: jest.fn().mockResolvedValue({ ...mockMeetingRole, isActive: 0 }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AgentService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<AgentService>(AgentService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAllTemplates', () => {
    it('should return all templates', async () => {
      const result = await service.findAllTemplates({});

      expect(prisma.roleTemplate.findMany).toHaveBeenCalled();
      expect(result).toHaveLength(1);
      expect(result[0].roleName).toBe('CTO');
    });

    it('should filter by roleType', async () => {
      await service.findAllTemplates({ roleType: 1 });

      expect(prisma.roleTemplate.findMany).toHaveBeenCalled();
    });
  });

  describe('findTemplateById', () => {
    it('should return a template by ID', async () => {
      const result = await service.findTemplateById('template_1');

      expect(result.roleName).toBe('CTO');
    });

    it('should throw NotFoundException for non-existent template', async () => {
      (prisma.roleTemplate.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.findTemplateById('template_999')).rejects.toThrow(NotFoundException);
    });
  });

  describe('createTemplate', () => {
    it('should create a new template', async () => {
      const dto = {
        roleName: 'CFO',
        systemPrompt: 'You are a CFO...',
      };

      const result = await service.createTemplate(dto);

      expect(prisma.roleTemplate.create).toHaveBeenCalled();
      expect(result.roleName).toBe('CFO');
    });
  });

  describe('addRoleToMeeting', () => {
    it('should add a role to a meeting', async () => {
      const dto = {
        templateId: 'template_1',
        roleName: 'CTO',
      };

      const result = await service.addRoleToMeeting('mt_1', dto);

      expect(prisma.meetingRole.create).toHaveBeenCalled();
      expect(result.roleName).toBe('CTO');
    });

    it('should throw BadRequestException when adding second referee', async () => {
      (prisma.meetingRole.findMany as jest.Mock).mockResolvedValue([
        { roleType: 1, speakOrder: 0 }, // Existing referee
      ]);

      const dto = { templateId: 'template_1', roleType: 1 };

      await expect(
        service.addRoleToMeeting('mt_1', dto)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getExpertLibrary', () => {
    it('should return system templates', async () => {
      const result = await service.getExpertLibrary();

      expect(prisma.roleTemplate.findMany).toHaveBeenCalled();
      expect(result).toHaveLength(1);
    });
  });
});
