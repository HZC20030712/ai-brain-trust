import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RefereeService } from './referee.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('referee')
@Controller('referee')
export class RefereeController {
  constructor(private readonly refereeService: RefereeService) {}

  @Get(':meetingId/token')
  @ApiOperation({ summary: 'Get speaking token status' })
  getTokenStatus(@Param('meetingId') meetingId: string) {
    return this.refereeService.getTokenStatus(meetingId);
  }

  @Post(':meetingId/token/allocate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Allocate speaking token to next agent' })
  allocateToken(@Param('meetingId') meetingId: string) {
    return this.refereeService.allocateToken(meetingId);
  }

  @Post(':meetingId/token/release')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Release speaking token' })
  releaseToken(
    @Param('meetingId') meetingId: string,
    @Body('roleId') roleId: string,
  ) {
    return this.refereeService.releaseToken(meetingId, roleId);
  }

  @Post(':meetingId/round')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Advance to next round' })
  advanceRound(@Param('meetingId') meetingId: string) {
    return this.refereeService.advanceRound(meetingId);
  }

  @Post(':meetingId/intervene')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Request human intervention' })
  requestIntervention(
    @Param('meetingId') meetingId: string,
    @Body() body: { roleId: string; reason: string },
  ) {
    return this.refereeService.requestIntervention(meetingId, body.roleId, body.reason);
  }

  @Post(':meetingId/summary')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Trigger stage summary' })
  triggerSummary(@Param('meetingId') meetingId: string) {
    return this.refereeService.triggerSummary(meetingId);
  }

  @Post(':meetingId/converge')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Force convergence' })
  forceConverge(
    @Param('meetingId') meetingId: string,
    @Body() body: { reason: string },
  ) {
    return this.refereeService.forceConverge(meetingId, body.reason);
  }

  @Post(':meetingId/review')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Send back for review' })
  sendBackForReview(
    @Param('meetingId') meetingId: string,
    @Body() body: { reason: string },
  ) {
    return this.refereeService.sendBackForReview(meetingId, body.reason);
  }
}
