import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { MeetingService } from './meeting.service';
import { CreateMeetingDto, UpdateMeetingDto, UpdateMeetingStatusDto, CreateBranchDto } from './dto/meeting.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('meetings')
@Controller('meetings')
export class MeetingController {
  constructor(private readonly meetingService: MeetingService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new meeting' })
  create(@Request() req, @Body() dto: CreateMeetingDto) {
    return this.meetingService.create(req.user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all meetings with pagination' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'pageSize', required: false })
  @ApiQuery({ name: 'sortBy', required: false })
  @ApiQuery({ name: 'sortOrder', required: false })
  findAll(
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ) {
    return this.meetingService.findAll({
      status: status ? parseInt(status, 10) : undefined,
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 20,
      sortBy,
      sortOrder,
    });
  }

  @Get(':meetingId')
  @ApiOperation({ summary: 'Get meeting details' })
  findOne(@Param('meetingId') meetingId: string) {
    return this.meetingService.findById(meetingId);
  }

  @Patch(':meetingId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update meeting information' })
  update(
    @Param('meetingId') meetingId: string,
    @Request() req,
    @Body() dto: UpdateMeetingDto,
  ) {
    return this.meetingService.update(meetingId, req.user.userId, dto);
  }

  @Put(':meetingId/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update meeting status' })
  updateStatus(
    @Param('meetingId') meetingId: string,
    @Body() dto: UpdateMeetingStatusDto,
  ) {
    return this.meetingService.updateStatus(meetingId, dto);
  }

  @Post(':meetingId/end')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'End a meeting' })
  end(
    @Param('meetingId') meetingId: string,
    @Body() dto: { force?: boolean; finalSummary?: boolean },
  ) {
    return this.meetingService.endMeeting(meetingId, dto);
  }

  @Post(':meetingId/branches')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a discussion branch (fork)' })
  createBranch(
    @Param('meetingId') meetingId: string,
    @Body() dto: CreateBranchDto,
  ) {
    return this.meetingService.createBranch(meetingId, dto);
  }

  @Post(':meetingId/branches/:branchId/switch')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Switch to a different branch' })
  switchBranch(
    @Param('meetingId') meetingId: string,
    @Param('branchId') branchId: string,
  ) {
    return this.meetingService.switchBranch(meetingId, branchId);
  }
}
