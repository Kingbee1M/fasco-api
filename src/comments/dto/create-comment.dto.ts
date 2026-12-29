import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateCommentDto {
  @ApiProperty({
    example: 'Does this linen shirt shrink after washing?',
    maxLength: 2000,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  comment!: string;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440001',
    description:
      'Optional target comment ID (parent or reply). When provided, creates a 1-sub-level reply under its top-level parent.',
  })
  @IsOptional()
  @IsUUID('4')
  replyToCommentId?: string;
}
