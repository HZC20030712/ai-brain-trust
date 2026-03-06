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
import { AgentService } from './agent.service';
import { CreateRoleTemplateDto, UpdateRoleTemplateDto, CreateMeetingRoleDto } from './dto/agent.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('agents')
@Controller('agents')
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  // Role Templates
  @Get('templates')
  @ApiOperation({ summary: 'Get all role templates' })
  @ApiQuery({ name: 'roleType', required: false })
  @ApiQuery({ name: 'isSystem', required: false })
  findAllTemplates(
    @Query('roleType') roleType?: string,
    @Query('isSystem') isSystem?: string,
  ) {
    return this.agentService.findAllTemplates({
      roleType: roleType ? parseInt(roleType, 10) : undefined,
      isSystem: isSystem ? parseInt(isSystem, 10) : undefined,
    });
  }

  @Get('templates/:templateId')
  @ApiOperation({ summary: 'Get role template by ID' })
  findTemplateById(@Param('templateId') templateId: string) {
    return this.agentService.findTemplateById(templateId);
  }

  @Post('templates')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a custom role template' })
  createTemplate(@Body() dto: CreateRoleTemplateDto) {
    return this.agentService.createTemplate(dto);
  }

  @Patch('templates/:templateId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a custom role template' })
  updateTemplate(
    @Param('templateId') templateId: string,
    @Body() dto: UpdateRoleTemplateDto,
  ) {
    return this.agentService.updateTemplate(templateId, dto);
  }

  // Expert Library
  @Get('experts')
  @ApiOperation({ summary: 'Get expert library (system predefined roles)' })
  getExpertLibrary() {
    return this.agentService.getExpertLibrary();
  }

  // Meeting Roles
  @Get('meetings/:meetingId/roles')
  @ApiOperation({ summary: 'Get all roles in a meeting' })
  findMeetingRoles(@Param('meetingId') meetingId: string) {
    return this.agentService.findMeetingRoles(meetingId);
  }

  @Post('meetings/:meetingId/roles')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add a role to a meeting' })
  addRoleToMeeting(
    @Param('meetingId') meetingId: string,
    @Body() dto: CreateMeetingRoleDto,
  ) {
    return this.agentService.addRoleToMeeting(meetingId, dto);
  }

  @Delete('meetings/:meetingId/roles/:roleId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove a role from a meeting' })
  removeRoleFromMeeting(
    @Param('meetingId') meetingId: string,
    @Param('roleId') roleId: string,
  ) {
    return this.agentService.removeRoleFromMeeting(meetingId, roleId);
  }

  // Mute/Unmute role
  @Patch('meetings/:meetingId/roles/:roleId/mute')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mute or unmute a role' })
  muteRole(
    @Param('meetingId') meetingId: string,
    @Param('roleId') roleId: string,
    @Body() body: { muted: boolean; reason?: string; duration?: number },
  ) {
    return this.agentService.muteRole(meetingId, roleId, body.muted, body.reason, body.duration);
  }

  // Update meeting role
  @Patch('meetings/:meetingId/roles/:roleId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a role in a meeting' })
  updateMeetingRole(
    @Param('meetingId') meetingId: string,
    @Param('roleId') roleId: string,
    @Body() body: {
      roleName?: string;
      personality?: string;
      expertise?: unknown;
      systemPrompt?: string;
      weight?: number;
    },
  ) {
    return this.agentService.updateMeetingRole(meetingId, roleId, body);
  }
}
