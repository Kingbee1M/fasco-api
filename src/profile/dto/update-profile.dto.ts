import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({
    description: 'Updated user first name',
    example: 'Idris',
    minLength: 1,
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstName?: string;

  @ApiPropertyOptional({
    description: 'Updated user last name',
    example: 'Babatunde',
    minLength: 1,
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastName?: string;

  @ApiPropertyOptional({
    description: 'Updated user middle name, or null to clear it',
    example: 'Oluwaseun',
    maxLength: 100,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  middleName?: string | null;

  @ApiPropertyOptional({
    description: 'Updated user phone number',
    example: '+2348012345678',
    minLength: 5,
    maxLength: 30,
  })
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(30)
  phoneNumber?: string;
}
