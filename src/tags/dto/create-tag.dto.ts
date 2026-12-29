import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateTagDto {
  @ApiProperty({ example: 'Linen', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  tagName!: string;
}
