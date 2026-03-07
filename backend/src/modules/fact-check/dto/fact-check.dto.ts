import { IsString, IsNumber, IsOptional, IsArray, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateFactCheckDto {
  @ApiProperty({ description: '消息ID' })
  @IsString()
  messageId: string;

  @ApiProperty({ description: '会议ID' })
  @IsString()
  meetingId: string;

  @ApiProperty({ description: '需要验证的陈述' })
  @IsString()
  statement: string;
}

export class FactCheckResultDto {
  @ApiProperty({ description: '陈述' })
  statement: string;

  @ApiProperty({ description: '验证结果: verified(已证实), disputed(有争议), unverified(未验证), false(虚假)' })
  result: 'verified' | 'disputed' | 'unverified' | 'false';

  @ApiProperty({ description: '置信度分数 0-100' })
  @IsNumber()
  @Min(0)
  @Max(100)
  confidenceScore: number;

  @ApiProperty({ description: '验证来源' })
  @IsArray()
  sources: { name: string; url?: string; snippet?: string }[];

  @ApiPropertyOptional({ description: '详细说明' })
  @IsOptional()
  @IsString()
  explanation?: string;

  @ApiPropertyOptional({ description: '相关事实' })
  @IsOptional()
  @IsArray()
  relatedFacts?: string[];
}

export class CheckStatementDto {
  @ApiProperty({ description: '需要验证的陈述' })
  @IsString()
  statement: string;

  @ApiPropertyOptional({ description: '验证类型: factual(事实), statistical(统计), claim(声明)' })
  @IsOptional()
  @IsString()
  checkType?: 'factual' | 'statistical' | 'claim';
}
