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
import { Roles } from '../auth/decorators/roles.decorator';
import {
  JwtAuthGuard,
  type AuthenticatedRequest,
} from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Role } from '../users/enums/role.enum';
import type { ApiResponse } from '../types/api-response.type';
import { UpdateAvatarDto } from '../profile/dto/update-avatar.dto';
import { UpdateProfileDto } from '../profile/dto/update-profile.dto';
import { AdminProfileService } from './admin-profile.service';
import type { UserProfilePayload } from '../profile/profile.service';
import { ApiExampleResponse } from '../swagger/api-example-response.decorator';

@Controller('admin/profile')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@ApiTags('Admin Profile')
export class AdminProfileController {
  constructor(private readonly adminProfileService: AdminProfileService) {}

  @Get()
  @ApiExampleResponse({
    status: 200,
    success: true,
    message: 'Profile retrieved successfully',
    payload: {
      id: '550e8400-e29b-41d4-a716-446655440020',
      firstName: 'Amina',
      lastName: 'Admin',
      middleName: null,
      email: 'admin@example.com',
      phoneNumber: '+2348012345678',
      avatar: null,
      role: 'admin',
    },
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  getProfile(
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<UserProfilePayload>> {
    return this.adminProfileService.getProfile(req.user.sub);
  }

  @Patch()
  @ApiBody({
    type: UpdateProfileDto,
    examples: {
      profile: {
        summary: 'Update admin profile details',
        value: {
          firstName: 'Amina',
          lastName: 'Admin',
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
      id: '550e8400-e29b-41d4-a716-446655440020',
      firstName: 'Amina',
      lastName: 'Admin',
      middleName: null,
      email: 'admin@example.com',
      phoneNumber: '+2348012345678',
      avatar: null,
      role: 'admin',
    },
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ): Promise<ApiResponse<UserProfilePayload>> {
    return this.adminProfileService.updateProfile(req.user.sub, dto);
  }

  @Patch('avatar')
  @ApiBody({
    type: UpdateAvatarDto,
    examples: {
      setAvatar: {
        summary: 'Set an existing uploaded avatar',
        value: { avatarId: '550e8400-e29b-41d4-a716-446655440021' },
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
      id: '550e8400-e29b-41d4-a716-446655440020',
      firstName: 'Amina',
      lastName: 'Admin',
      middleName: null,
      email: 'admin@example.com',
      phoneNumber: '+2348012345678',
      avatar: {
        id: '550e8400-e29b-41d4-a716-446655440021',
        name: 'admin-avatar.jpg',
        mimeType: 'image/jpeg',
        size: 24576,
        url: 'https://cdn.example.com/avatars/admin.jpg',
        createdAt: '2026-12-24T09:00:00.000Z',
      },
      role: 'admin',
    },
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  updateAvatar(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateAvatarDto,
  ): Promise<ApiResponse<UserProfilePayload>> {
    return this.adminProfileService.updateAvatar(req.user.sub, dto);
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
    return this.adminProfileService.deleteProfile(req.user.sub);
  }
}
