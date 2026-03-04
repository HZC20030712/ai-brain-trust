import { IsString, IsOptional, IsNumber, IsArray, IsDateString, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMeetingDto {
  @ApiProperty({ example: '微服务架构拆分方案' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ example: '设计电商订单系统的微服务拆分方案' })
  @IsOptional()
  @IsString()
  topic?: string;

  @ApiPropertyOptional({ example: '需要支持高并发、日志追踪、监控告警等功能' })
  @IsOptional()
  @IsString()
  requirements?: string;

  @ApiPropertyOptional({ example: ['团队10人', '预算100万', '工期6个月'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  constraints?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  budgetLimit?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  deadline?: string;

  @ApiPropertyOptional({ example: ['Spring Boot', 'Kubernetes', 'Redis'] })
  @IsOptional()
  @IsArray()
  techStack?: string[];

  @ApiPropertyOptional({ example: ['role_cto', 'role_arch'] })
  @IsOptional()
  @IsArray()
  roleIds?: string[];

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  maxRounds?: number;

  @ApiPropertyOptional()
  @IsOptional()
  settings?: {
    autoSummaryInterval?: number;
    enableFactCheck?: boolean;
    allowPrivateMsg?: boolean;
    consensusThreshold?: number;
  };
}

export class UpdateMeetingDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  topic?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  requirements?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  constraints?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  budgetLimit?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  deadline?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  techStack?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  maxRounds?: number;

  @ApiPropertyOptional()
  @IsOptional()
  settings?: {
    autoSummaryInterval?: number;
    enableFactCheck?: boolean;
    allowPrivateMsg?: boolean;
    consensusThreshold?: number;
  };
}

export class UpdateMeetingStatusDto {
  @ApiProperty({ example: 'running', enum: ['init', 'preparing', 'running', 'paused', 'completed', 'archived'] })
  @IsString()
  status: string;

  @ApiPropertyOptional({ example: '用户手动结束' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class CreateBranchDto {
  @ApiProperty({ example: '备选方案A' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'msg_123' })
  @IsString()
  forkFromMessageId: string;

  @ApiPropertyOptional({ example: '基于事件驱动的架构方案' })
  @IsOptional()
  @IsString()
  description?: string;
}
