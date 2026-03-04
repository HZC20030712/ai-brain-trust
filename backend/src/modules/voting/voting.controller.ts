import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { VotingService } from './voting.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('voting')
@Controller('votes')
export class VotingController {
  constructor(private readonly votingService: VotingService) {}

  @Post(':meetingId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cast a vote' })
  createVote(
    @Param('meetingId') meetingId: string,
    @Body() body: {
      roleId: string;
      targetMessageId?: string;
      voteType: number;
      confidenceScore: number;
      riskDescription?: string;
      reasoning?: string;
    },
  ) {
    return this.votingService.createVote(meetingId, body);
  }

  @Get(':meetingId')
  @ApiOperation({ summary: 'Get all votes for a meeting' })
  getVotes(@Param('meetingId') meetingId: string) {
    return this.votingService.getVotes(meetingId);
  }

  @Get(':meetingId/result')
  @ApiOperation({ summary: 'Get voting result' })
  getVoteResult(@Param('meetingId') meetingId: string) {
    return this.votingService.getVoteResult(meetingId);
  }
}
