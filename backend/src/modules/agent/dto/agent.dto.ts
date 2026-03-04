import { IsString, IsOptional, IsNumber, IsArray, IsBoolean, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRoleTemplateDto {
  @ApiProperty({ example: 'CTO' })
  @IsString()
  roleName: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiPropertyOptional({ example: '技术导向，注重创新和实用性' })
  @IsOptional()
  @IsString()
  personality?: string;

  @ApiPropertyOptional({ example: ['技术架构', '技术选型', '系统设计'] })
  @IsOptional()
  @IsArray()
  expertise?: string[];

  @ApiPropertyOptional({ example: '技术优先，注重系统可扩展性和性能' })
  @IsOptional()
  @IsString()
  values?: string;

  @ApiProperty({ description: 'System prompt for LLM' })
  @IsString()
  systemPrompt: string;

  @ApiPropertyOptional({ example: 1.0 })
  @IsOptional()
  @IsNumber()
  @Min(0.1)
  @Max(2.0)
  defaultWeight?: number;

  @ApiPropertyOptional({ example: 0, enum: [0, 1, 2, 3] })
  @IsOptional()
  @IsNumber()
  roleType?: number;
}

export class UpdateRoleTemplateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  roleName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  personality?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  expertise?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  values?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  systemPrompt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  defaultWeight?: number;
}

export class CreateMeetingRoleDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  templateId?: string;

  @ApiPropertyOptional({ example: '技术总监' })
  @IsOptional()
  @IsString()
  roleName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  personality?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  expertise?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  values?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  systemPrompt?: string;

  @ApiPropertyOptional({ example: 0, enum: [0, 1, 2, 3] })
  @IsOptional()
  @IsNumber()
  roleType?: number;

  @ApiPropertyOptional({ example: 1.0 })
  @IsOptional()
  @IsNumber()
  @Min(0.1)
  @Max(2.0)
  weight?: number;
}
