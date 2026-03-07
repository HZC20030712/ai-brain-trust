import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FactCheckService } from './fact-check.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('fact-check')
@Controller('fact-check')
export class FactCheckController {
  constructor(private readonly factCheckService: FactCheckService) {}

  @Get(':meetingId/status')
  @ApiOperation({ summary: 'Get fact check status for a meeting' })
  getStatus(@Param('meetingId') meetingId: string) {
    return this.factCheckService.getFactCheckStatus(meetingId);
  }

  @Post(':meetingId/messages/:messageId/check')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Fact check a specific message' })
  checkMessage(
    @Param('meetingId') meetingId: string,
    @Param('messageId') messageId: string,
  ) {
    return this.factCheckService.checkMessage(messageId, meetingId);
  }

  @Post(':meetingId/check-all')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Fact check all messages in a meeting' })
  checkMeeting(@Param('meetingId') meetingId: string) {
    return this.factCheckService.checkMeeting(meetingId);
  }
}
