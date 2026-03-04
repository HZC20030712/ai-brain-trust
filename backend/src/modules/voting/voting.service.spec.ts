import { Test, TestingModule } from '@nestjs/testing';
import { VotingService } from './voting.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('VotingService', () => {
  let service: VotingService;
  let prisma: Partial<PrismaService>;

  const mockVote = {
    voteId: BigInt(1),
    meetingId: BigInt(1),
    roleId: BigInt(1),
    targetMessageId: null,
    voteType: 1,
    confidenceScore: 80,
    riskDescription: null,
    reasoning: 'Looks good',
    createdAt: new Date(),
    role: {
      roleId: BigInt(1),
      roleName: 'CTO',
      roleType: 0,
    },
  };

  const mockMeeting = {
    meetingId: BigInt(1),
    title: 'Test Meeting',
  };

  beforeEach(async () => {
    prisma = {
      vote: {
        findMany: jest.fn().mockResolvedValue([mockVote]),
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue(mockVote),
      },
      meeting: {
        findUnique: jest.fn().mockResolvedValue(mockMeeting),
      },
      meetingEvent: {
        create: jest.fn().mockResolvedValue({}),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VotingService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<VotingService>(VotingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createVote', () => {
    it('should create a new vote', async () => {
      const data = {
        roleId: 'role_1',
        voteType: 1,
        confidenceScore: 85,
        reasoning: 'Approved',
      };

      const result = await service.createVote('mt_1', data);

      expect(prisma.vote.create).toHaveBeenCalled();
      expect(result.confidenceScore).toBe(80);
    });

    it('should throw BadRequestException when role already voted', async () => {
      (prisma.vote.findFirst as jest.Mock).mockResolvedValue(mockVote);

      const data = {
        roleId: 'role_1',
        voteType: 1,
        confidenceScore: 85,
      };

      await expect(
        service.createVote('mt_1', data)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getVoteResult', () => {
    it('should calculate vote results', async () => {
      const result = await service.getVoteResult('mt_1');

      expect(result.averageScore).toBe(80);
      expect(result.isPassed).toBe(true);
    });

    it('should handle no votes', async () => {
      (prisma.vote.findMany as jest.Mock).mockResolvedValue([]);

      const result = await service.getVoteResult('mt_1');

      expect(result.averageScore).toBe(0);
      expect(result.isPassed).toBe(false);
    });

    it('should handle veto', async () => {
      (prisma.vote.findMany as jest.Mock).mockResolvedValue([
        { voteType: 3, confidenceScore: 60, role: { roleId: BigInt(1), roleName: 'CTO', roleType: 0 } },
        { voteType: 3, confidenceScore: 70, role: { roleId: BigInt(2), roleName: 'CFO', roleType: 0 } },
        { voteType: 1, confidenceScore: 80, role: { roleId: BigInt(3), roleName: 'Architect', roleType: 0 } },
      ]);

      const result = await service.getVoteResult('mt_1');

      expect(result.isVetoed).toBe(true);
    });

    it('should require revote when below threshold', async () => {
      (prisma.vote.findMany as jest.Mock).mockResolvedValue([
        { voteType: 1, confidenceScore: 50, role: { roleId: BigInt(1), roleName: 'CTO', roleType: 0 } },
      ]);

      const result = await service.getVoteResult('mt_1');

      expect(result.requiresRevote).toBe(true);
    });
  });

  describe('getVotes', () => {
    it('should return all votes', async () => {
      const result = await service.getVotes('mt_1');

      expect(result).toHaveLength(1);
      expect(result[0].confidenceScore).toBe(80);
    });
  });
});
