import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateThemeDto {
  @ApiProperty({ example: 'Summer Linen Edit', maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440012',
    description: 'Color UUID from the colors table to use as the theme color',
  })
  @IsOptional()
  @IsUUID('4')
  themeColorId?: string;
}
