import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ProductVariationDto } from './product-variation.dto';

export class CreateProductDto {
  @ApiProperty({ example: 'SKU-LINEN-001', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  sku!: string;

  @ApiProperty({ example: 'Relaxed Linen Overshirt', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title!: string;

  @ApiPropertyOptional({ example: 'Breathable woven shirt for warm weather.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: 1200000,
    description: 'Price in Nigerian kobo (e.g., 1200000 = ₦12,000)',
  })
  @IsInt()
  @Min(0)
  priceInKobo!: number;

  @ApiProperty({ example: 25, default: 0 })
  @IsInt()
  @Min(0)
  numberInStock!: number;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440030',
    nullable: true,
    description: 'Media UUID returned by POST /media/upload',
  })
  @IsOptional()
  @IsUUID('4')
  coverImage?: string | null;

  @ApiPropertyOptional({
    type: [String],
    nullable: true,
    example: [
      '550e8400-e29b-41d4-a716-446655440031',
      '550e8400-e29b-41d4-a716-446655440032',
    ],
    description: 'Media UUIDs returned by POST /media/upload',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  gallery?: string[] | null;

  @ApiPropertyOptional({ type: ProductVariationDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ProductVariationDto)
  variation?: ProductVariationDto;

  @ApiPropertyOptional({
    type: [String],
    example: [
      '550e8400-e29b-41d4-a716-446655440014',
      '550e8400-e29b-41d4-a716-446655440015',
    ],
    description: 'Color UUIDs from the colors table to link via product_colors',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  colorIds?: string[];

  @ApiPropertyOptional({
    type: [String],
    example: [
      '550e8400-e29b-41d4-a716-446655440016',
      '550e8400-e29b-41d4-a716-446655440017',
    ],
    description: 'Tag UUIDs from the tags table to link via product_tags',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  tagIds?: string[];
}
