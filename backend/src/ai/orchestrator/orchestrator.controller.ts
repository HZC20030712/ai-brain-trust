import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { OrchestratorService } from './orchestrator.service';
import { JwtAuthGuard } from '../../modules/auth/guards/jwt-auth.guard';

@ApiTags('orchestrator')
@Controller('orchestrator')
export class OrchestratorController {
  constructor(private readonly orchestratorService: OrchestratorService) {}

  @Get(':meetingId/status')
  @ApiOperation({ summary: 'Get orchestrator status for a meeting' })
  getStatus(@Param('meetingId') meetingId: string) {
    return {
      meetingId,
      active: true,
      message: 'Orchestrator is active',
    };
  }

  @Post(':meetingId/trigger-round')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Trigger a discussion round for all agents' })
  triggerRound(@Param('meetingId') meetingId: string) {
    return this.orchestratorService.triggerDiscussionRound(meetingId);
  }

  @Post(':meetingId/summary')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate meeting summary' })
  generateSummary(@Param('meetingId') meetingId: string) {
    return this.orchestratorService.generateSummary(meetingId);
  }
}
