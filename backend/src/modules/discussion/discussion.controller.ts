import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { DiscussionService } from './discussion.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('discussions')
@Controller('discussions')
export class DiscussionController {
  constructor(private readonly discussionService: DiscussionService) {}

  @Get(':meetingId/messages')
  @ApiOperation({ summary: 'Get discussion messages' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'roundNumber', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'pageSize', required: false })
  getMessages(
    @Param('meetingId') meetingId: string,
    @Query('branchId') branchId?: string,
    @Query('roundNumber') roundNumber?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.discussionService.getMessages(meetingId, {
      branchId,
      roundNumber: roundNumber ? parseInt(roundNumber, 10) : undefined,
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 50,
    });
  }

  @Post(':meetingId/messages')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Send a message in the discussion' })
  createMessage(
    @Param('meetingId') meetingId: string,
    @Body() body: {
      roleId?: string;
      content: string;
      thinkingContent?: string;
      messageType?: number;
      branchId?: string;
      parentId?: string;
    },
  ) {
    return this.discussionService.createMessage(meetingId, body);
  }

  @Patch('messages/:messageId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Edit a message (god hand)' })
  updateMessage(
    @Param('messageId') messageId: string,
    @Body('content') content: string,
  ) {
    return this.discussionService.updateMessage(messageId, content);
  }

  @Delete('messages/:messageId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a message' })
  deleteMessage(@Param('messageId') messageId: string) {
    return this.discussionService.deleteMessage(messageId);
  }

  @Post('messages/:messageId/reactions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add reaction to a message' })
  addReaction(
    @Param('messageId') messageId: string,
    @Body() body: { roleId: string; reaction: string },
  ) {
    return this.discussionService.addReaction(messageId, body.roleId, body.reaction);
  }

  @Get(':meetingId/consensus')
  @ApiOperation({ summary: 'Get consensus heatmap' })
  getConsensus(@Param('meetingId') meetingId: string) {
    return this.discussionService.getConsensus(meetingId);
  }
}
