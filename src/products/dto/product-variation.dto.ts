import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';

export class ProductVariationDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  color!: boolean;

  @ApiPropertyOptional({ example: ['#333673', '#678822'], type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  colorValues?: string[];

  @ApiProperty({ example: true })
  @IsBoolean()
  size!: boolean;

  @ApiPropertyOptional({ example: ['XL', 'SM'], type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  sizeValues?: string[];
}