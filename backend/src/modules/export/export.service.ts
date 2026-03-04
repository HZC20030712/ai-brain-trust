import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ExportService {
  constructor(private readonly prisma: PrismaService) {}

  async generateReport(meetingId: string, options: { reportType?: number } = {}) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
      include: {
        roles: { where: { isActive: 1 } },
        messages: { where: { isDeleted: 0 }, orderBy: { createdAt: 'desc' }, take: 100 },
        votes: { include: { role: true } },
      },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    const reportType = options.reportType || 1; // Default to final report

    // Generate executive summary
    const executiveSummary = this.generateExecutiveSummary(meeting);

    // Generate markdown content
    const markdownContent = this.generateMarkdownReport(meeting, executiveSummary);

    // Save report
    const report = await this.prisma.report.create({
      data: {
        meetingId: BigInt(id),
        reportType,
        executiveSummary: JSON.stringify(executiveSummary),
        markdownContent,
        isFinal: reportType === 1 ? 1 : 0,
      },
    });

    return {
      id: `report_${report.reportId}`,
      meetingId: `mt_${meeting.meetingId}`,
      reportType: reportType === 1 ? 'final' : 'interim',
      executiveSummary,
      createdAt: report.createdAt.toISOString(),
    };
  }

  async generateOpenClaw(meetingId: string) {
    const id = this.parseMeetingId(meetingId);
    const meeting = await this.prisma.meeting.findUnique({
      where: { meetingId: BigInt(id) },
      include: {
        roles: { where: { isActive: 1 } },
        messages: { where: { isDeleted: 0 }, orderBy: { createdAt: 'desc' } },
        votes: true,
      },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meetingId} not found`);
    }

    // Calculate consensus score
    const votes = meeting.votes;
    const consensusScore = votes.length > 0
      ? Math.round(votes.reduce((sum, v) => sum + (v.confidenceScore || 0), 0) / votes.length)
      : 0;

    const openClawOutput = {
      schema_version: '1.0',
      meeting_id: `mt_${meeting.meetingId}`,
      export_timestamp: new Date().toISOString(),
      content: {
        executive_summary: {
          topic: meeting.topic || meeting.title,
          conclusion: this.extractConclusion(meeting.messages),
          consensus_score: consensusScore,
          confidence_level: consensusScore >= 80 ? 'high' : consensusScore >= 60 ? 'medium' : 'low',
        },
        solution: {
          description: this.extractSolution(meeting.messages),
          justification: this.extractJustification(meeting.messages),
          key_decisions: this.extractKeyDecisions(meeting.messages),
        },
        resources: {
          budget: { required: meeting.budgetLimit?.toString() || '0', available: '0' },
          timeline: { required: meeting.deadline?.toISOString() || '', available: '' },
          personnel: { required: meeting.roles.length.toString(), available: meeting.roles.length.toString() },
        },
        risks: this.extractRisks(meeting.votes),
        alternatives: [],
        metadata: {
          agent_count: meeting.roles.length,
          message_count: meeting.messages.length,
          duration_minutes: Math.round((Date.now() - meeting.createdAt.getTime()) / 60000),
          branches_count: 1,
        },
      },
      webhook_payload: null,
    };

    return openClawOutput;
  }

  async getReports(meetingId: string) {
    const id = this.parseMeetingId(meetingId);
    const reports = await this.prisma.report.findMany({
      where: { meetingId: BigInt(id) },
      orderBy: { createdAt: 'desc' },
    });

    return reports.map((r) => ({
      id: `report_${r.reportId}`,
      reportType: r.reportType === 1 ? 'final' : r.reportType === 2 ? 'branch_comparison' : 'interim',
      isFinal: r.isFinal === 1,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async getReportById(reportId: string) {
    const id = this.parseReportId(reportId);
    const report = await this.prisma.report.findUnique({
      where: { reportId: BigInt(id) },
    });

    if (!report) {
      throw new NotFoundException(`Report ${reportId} not found`);
    }

    return {
      id: `report_${report.reportId}`,
      meetingId: `mt_${report.meetingId}`,
      reportType: report.reportType === 1 ? 'final' : 'interim',
      executiveSummary: JSON.parse(report.executiveSummary || '{}'),
      markdownContent: report.markdownContent,
      createdAt: report.createdAt.toISOString(),
    };
  }

  private parseMeetingId(id: string): number {
    const parsed = id.replace('mt_', '');
    const num = parseInt(parsed, 10);
    if (isNaN(num)) throw new Error('Invalid meeting ID');
    return num;
  }

  private parseReportId(id: string): number {
    const parsed = id.replace('report_', '');
    const num = parseInt(parsed, 10);
    if (isNaN(num)) throw new Error('Invalid report ID');
    return num;
  }

  private generateExecutiveSummary(meeting: any) {
    const totalMessages = meeting.messages?.length || 0;
    const totalVotes = meeting.votes?.length || 0;
    const avgScore = totalVotes > 0
      ? Math.round(meeting.votes.reduce((sum: number, v: any) => sum + (v.confidenceScore || 0), 0) / totalVotes)
      : 0;

    return {
      topic: meeting.topic || meeting.title,
      participants: meeting.roles?.map((r: any) => r.roleName) || [],
      duration: Math.round((Date.now() - meeting.createdAt.getTime()) / 60000),
      consensusScore: avgScore,
      keyConclusion: this.extractConclusion(meeting.messages),
    };
  }

  private generateMarkdownReport(meeting: any, summary: any): string {
    return `# AI智囊团会议报告

## 1. 执行总结
- **会议主题**: ${summary.topic}
- **参与Agent**: ${summary.participants.join(', ')}
- **会议时长**: ${summary.duration}分钟
- **最终共识度**: ${summary.consensusScore}%
- **核心结论**: ${summary.keyConclusion}

## 2. 方案详情
### 2.1 推荐方案
${this.extractSolution(meeting.messages)}

### 2.2 方案论证
${this.extractJustification(meeting.messages)}

## 3. 讨论摘要
${meeting.messages?.slice(0, 10).map((m: any) => `- **${m.role?.roleName || 'System'}**: ${m.content.substring(0, 100)}...`).join('\n') || '无'}

---
*Generated by AI Brain Trust System*
`;
  }

  private extractConclusion(messages: any[]): string {
    if (!messages || messages.length === 0) return 'No conclusion reached';
    const lastMessage = messages[0];
    return lastMessage?.content?.substring(0, 200) || 'No conclusion reached';
  }

  private extractSolution(messages: any[]): string {
    return this.extractConclusion(messages);
  }

  private extractJustification(messages: any[]): string {
    return messages?.slice(0, 5).map((m: any) => m.content).join('\n\n') || '';
  }

  private extractKeyDecisions(messages: any[]): string[] {
    return messages?.slice(0, 5).map((m: any) => m.content.substring(0, 100)) || [];
  }

  private extractRisks(votes: any[]): any[] {
    return votes
      .filter((v) => v.voteType === 3 && v.riskDescription)
      .map((v) => ({
        description: v.riskDescription,
        probability: 50,
        impact: 'medium',
        quantified_loss: 'TBD',
        mitigation: 'To be determined',
      }));
  }
}
