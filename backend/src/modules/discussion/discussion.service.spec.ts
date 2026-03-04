import { Test, TestingModule } from '@nestjs/testing';
import { DiscussionService } from './discussion.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('DiscussionService', () => {
  let service: DiscussionService;
  let prisma: Partial<PrismaService>;

  const mockMessage = {
    messageId: BigInt(1),
    meetingId: BigInt(1),
    roleId: BigInt(1),
    parentId: null,
    forkFrom: null,
    branchId: 'main',
    roundNumber: 1,
    messageType: 0,
    content: 'Test message',
    thinkingContent: null,
    confidenceScore: null,
    metadata: null,
    isEdited: 0,
    isDeleted: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    role: {
      roleId: BigInt(1),
      roleName: 'CTO',
      avatarUrl: null,
      roleType: 0,
    },
  };

  const mockMeeting = {
    meetingId: BigInt(1),
    status: 2, // running
    currentRound: 1,
    maxRounds: 10,
  };

  beforeEach(async () => {
    prisma = {
      message: {
        findMany: jest.fn().mockResolvedValue([mockMessage]),
        findUnique: jest.fn().mockResolvedValue(mockMessage),
        create: jest.fn().mockResolvedValue(mockMessage),
        update: jest.fn().mockResolvedValue({ ...mockMessage, isEdited: 1 }),
        count: jest.fn().mockResolvedValue(1),
      },
      meeting: {
        findUnique: jest.fn().mockResolvedValue(mockMeeting),
      },
      meetingEvent: {
        create: jest.fn().mockResolvedValue({}),
      },
      vote: {
        findMany: jest.fn().mockResolvedValue([]),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DiscussionService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<DiscussionService>(DiscussionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getMessages', () => {
    it('should return messages for a meeting', async () => {
      const result = await service.getMessages('mt_1', {});

      expect(prisma.message.findMany).toHaveBeenCalled();
      expect(result.items).toHaveLength(1);
    });

    it('should filter by branchId', async () => {
      await service.getMessages('mt_1', { branchId: 'main' });

      expect(prisma.message.findMany).toHaveBeenCalled();
    });
  });

  describe('createMessage', () => {
    it('should create a new message', async () => {
      const data = {
        roleId: 'role_1',
        content: 'New message',
        messageType: 0,
      };

      const result = await service.createMessage('mt_1', data);

      expect(prisma.message.create).toHaveBeenCalled();
      expect(result.content).toBe('Test message');
    });

    it('should throw BadRequestException when meeting not running', async () => {
      (prisma.meeting.findUnique as jest.Mock).mockResolvedValue({
        ...mockMeeting,
        status: 0, // init
      });

      await expect(
        service.createMessage('mt_1', { content: 'Test' })
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateMessage', () => {
    it('should update a message', async () => {
      const result = await service.updateMessage('msg_1', 'Updated content');

      expect(prisma.message.update).toHaveBeenCalled();
      expect(result.isEdited).toBe(true);
    });

    it('should throw NotFoundException for non-existent message', async () => {
      (prisma.message.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.updateMessage('msg_999', 'Content')
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getConsensus', () => {
    it('should return consensus data', async () => {
      const result = await service.getConsensus('mt_1');

      expect(result.overallScore).toBe(0);
      expect(result.dimensionScores).toBeDefined();
    });

    it('should calculate consensus from votes', async () => {
      (prisma.vote.findMany as jest.Mock).mockResolvedValue([
        { confidenceScore: 80, role: { roleId: BigInt(1), roleName: 'CTO', roleType: 0 } },
        { confidenceScore: 90, role: { roleId: BigInt(2), roleName: 'CFO', roleType: 0 } },
      ]);

      const result = await service.getConsensus('mt_1');

      expect(result.overallScore).toBe(85);
    });
  });
});
