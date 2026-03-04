import { Test, TestingModule } from '@nestjs/testing';
import { MeetingService } from './meeting.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('MeetingService', () => {
  let service: MeetingService;
  let prisma: Partial<PrismaService>;

  const mockMeeting = {
    meetingId: BigInt(1),
    title: 'Test Meeting',
    topic: 'Test Topic',
    requirements: 'Test Requirements',
    budgetLimit: null,
    deadline: null,
    techStack: null,
    status: 0,
    currentRound: 0,
    maxRounds: 10,
    branchName: 'main',
    forkFrom: null,
    config: { autoSummaryInterval: 5, enableFactCheck: true },
    createdAt: new Date(),
    updatedAt: new Date(),
    archivedAt: null,
    userId: BigInt(1),
    user: {
      userId: BigInt(1),
      username: 'testuser',
      avatarUrl: null,
    },
  };

  beforeEach(async () => {
    prisma = {
      meeting: {
        create: jest.fn().mockResolvedValue(mockMeeting),
        findMany: jest.fn().mockResolvedValue([mockMeeting]),
        findUnique: jest.fn().mockResolvedValue(mockMeeting),
        update: jest.fn().mockResolvedValue({ ...mockMeeting, status: 2 }),
        count: jest.fn().mockResolvedValue(1),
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
        MeetingService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<MeetingService>(MeetingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new meeting', async () => {
      const dto = {
        title: 'New Meeting',
        topic: 'Topic',
        requirements: 'Requirements',
        maxRounds: 10,
      };

      const result = await service.create(1, dto);

      expect(prisma.meeting.create).toHaveBeenCalled();
      expect(result.title).toBe('New Meeting');
    });
  });

  describe('findAll', () => {
    it('should return paginated meetings', async () => {
      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(prisma.meeting.findMany).toHaveBeenCalled();
      expect(result.total).toBe(1);
      expect(result.items).toHaveLength(1);
    });
  });

  describe('findById', () => {
    it('should return meeting details', async () => {
      const result = await service.findById('mt_1');

      expect(prisma.meeting.findUnique).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should throw NotFoundException for non-existent meeting', async () => {
      (prisma.meeting.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.findById('mt_999')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateStatus', () => {
    it('should update meeting status', async () => {
      const result = await service.updateStatus('mt_1', { status: 'running' });

      expect(result.status).toBe('running');
    });

    it('should throw BadRequestException for invalid transition', async () => {
      // Meeting is in init status (0), cannot transition to completed (4)
      await expect(
        service.updateStatus('mt_1', { status: 'completed' })
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('endMeeting', () => {
    it('should end a meeting', async () => {
      const result = await service.endMeeting('mt_1', {});

      expect(result.status).toBe('completed');
    });
  });

  describe('createBranch', () => {
    it('should create a new branch', async () => {
      const result = await service.createBranch('mt_1', {
        name: 'Branch A',
        forkFromMessageId: 'msg_1',
      });

      expect(prisma.meeting.create).toHaveBeenCalled();
      expect(result.name).toBe('Branch A');
    });
  });
});
