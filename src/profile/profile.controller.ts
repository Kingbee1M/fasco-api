import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import {
  type AuthenticatedRequest,
  JwtAuthGuard,
} from '../auth/guards/jwt-auth.guard';
import type { ApiResponse } from '../types/api-response.type';
import { UpdateAvatarDto } from './dto/update-avatar.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ProfileService, type UserProfilePayload } from './profile.service';
import { ApiExampleResponse } from '../swagger/api-example-response.decorator';

@Controller('profile')
@UseGuards(JwtAuthGuard)
@ApiTags('Profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  @ApiExampleResponse({
    status: 200,
    success: true,
    message: 'Profile retrieved successfully',
    payload: {
      id: '550e8400-e29b-41d4-a716-446655440000',
      firstName: 'Idris',
      lastName: 'Babatunde',
      middleName: null,
      email: 'idris@example.com',
      phoneNumber: '+2348012345678',
      avatar: null,
      role: 'customer',
    },
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  getProfile(
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<UserProfilePayload>> {
    return this.profileService.getProfile(req.user.sub);
  }

  @Patch()
  @ApiBody({
    type: UpdateProfileDto,
    examples: {
      profile: {
        summary: 'Update profile details',
        value: {
          firstName: 'Idris',
          lastName: 'Babatunde',
          middleName: 'Oluwaseun',
          phoneNumber: '+2348012345678',
        },
      },
    },
  })
  @ApiExampleResponse({
    status: 200,
    success: true,
    message: 'Profile updated successfully',
    payload: {
      id: '550e8400-e29b-41d4-a716-446655440000',
      firstName: 'Idris',
      lastName: 'Babatunde',
      middleName: 'Oluwaseun',
      email: 'idris@example.com',
      phoneNumber: '+2348012345678',
      avatar: null,
      role: 'customer',
    },
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ): Promise<ApiResponse<UserProfilePayload>> {
    return this.profileService.updateProfile(req.user.sub, dto);
  }

  @Patch('avatar')
  @ApiBody({
    type: UpdateAvatarDto,
    examples: {
      setAvatar: {
        summary: 'Set an existing uploaded avatar',
        value: { avatarId: '550e8400-e29b-41d4-a716-446655440010' },
      },
      removeAvatar: {
        summary: 'Remove the current avatar',
        value: { avatarId: null },
      },
    },
  })
  @ApiExampleResponse({
    status: 200,
    success: true,
    message: 'Avatar updated successfully',
    payload: {
      id: '550e8400-e29b-41d4-a716-446655440000',
      firstName: 'Idris',
      lastName: 'Babatunde',
      middleName: null,
      email: 'idris@example.com',
      phoneNumber: '+2348012345678',
      avatar: {
        id: '550e8400-e29b-41d4-a716-446655440010',
        name: 'avatar.jpg',
        mimeType: 'image/jpeg',
        size: 24576,
        url: 'https://cdn.example.com/avatars/idris.jpg',
        createdAt: '2026-12-24T09:00:00.000Z',
      },
      role: 'customer',
    },
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  updateAvatar(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateAvatarDto,
  ): Promise<ApiResponse<UserProfilePayload>> {
    return this.profileService.updateAvatar(req.user.sub, dto);
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  @ApiExampleResponse({
    status: 200,
    success: true,
    message: 'Profile deleted successfully',
    payload: null,
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  deleteProfile(@Req() req: AuthenticatedRequest): Promise<ApiResponse<null>> {
    return this.profileService.deleteProfile(req.user.sub);
  }
}
