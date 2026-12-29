import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, ValidateIf } from 'class-validator';

export class UpdateAvatarDto {
  @ApiProperty({
    description: 'UUID of the avatar to set, or null to remove the current avatar',
    example: '550e8400-e29b-41d4-a716-446655440000',
    nullable: true,
    type: String,
  })
  @ValidateIf((_, value) => value !== null)
  @IsUUID('4', { message: 'avatarId must be a valid UUID or null' })
  avatarId!: string | null;
}
