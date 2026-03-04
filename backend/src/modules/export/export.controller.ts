import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ExportService } from './export.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('export')
@Controller('exports')
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Post(':meetingId/report')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate meeting report' })
  generateReport(
    @Param('meetingId') meetingId: string,
    @Body() body: { reportType?: number },
  ) {
    return this.exportService.generateReport(meetingId, body);
  }

  @Get(':meetingId/reports')
  @ApiOperation({ summary: 'Get all reports for a meeting' })
  getReports(@Param('meetingId') meetingId: string) {
    return this.exportService.getReports(meetingId);
  }

  @Get('reports/:reportId')
  @ApiOperation({ summary: 'Get report by ID' })
  getReportById(@Param('reportId') reportId: string) {
    return this.exportService.getReportById(reportId);
  }

  @Post(':meetingId/openclaw')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate Open Claw JSON output' })
  generateOpenClaw(@Param('meetingId') meetingId: string) {
    return this.exportService.generateOpenClaw(meetingId);
  }
}
