import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { Media } from '../media/entities/media.entity';
import { MediaService, type MediaResponseDto } from '../media/media.service';
import type { ApiResponse } from '../types/api-response.type';
import { User } from '../users/entities/user.entity';
import type { Role } from '../users/enums/role.enum';
import type { UpdateAvatarDto } from './dto/update-avatar.dto';
import type { UpdateProfileDto } from './dto/update-profile.dto';

export interface UserProfilePayload {
  id: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  email: string;
  phoneNumber: string;
  avatar: MediaResponseDto | null;
  role: Role;
}

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(Media)
    private readonly mediaRepository: Repository<Media>,
    private readonly mediaService: MediaService,
  ) {}

  async getProfile(userId: string): Promise<ApiResponse<UserProfilePayload>> {
    const user = await this.findUserOrThrow(userId);
    const payload = await this.toProfilePayload(user);

    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Profile retrieved successfully',
      payload,
      timestamp: new Date().toISOString(),
    };
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<ApiResponse<UserProfilePayload>> {
    const user = await this.findUserOrThrow(userId);

    if (dto.phoneNumber !== undefined) {
      const normalizedPhone = dto.phoneNumber.trim();
      const phoneTaken = await this.usersRepository.findOne({
        where: {
          phoneNumber: normalizedPhone,
          id: Not(userId),
        },
      });

      if (phoneTaken) {
        throw new ConflictException(
          'A user with that phone number already exists',
        );
      }

      user.phoneNumber = normalizedPhone;
    }

    if (dto.firstName !== undefined) {
      user.firstName = dto.firstName.trim();
    }

    if (dto.lastName !== undefined) {
      user.lastName = dto.lastName.trim();
    }

    if (dto.middleName !== undefined) {
      user.middleName = dto.middleName ? dto.middleName.trim() : null;
    }

    const updatedUser = await this.usersRepository.save(user);
    const payload = await this.toProfilePayload(updatedUser);

    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Profile updated successfully',
      payload,
      timestamp: new Date().toISOString(),
    };
  }

  async updateAvatar(
    userId: string,
    dto: UpdateAvatarDto,
  ): Promise<ApiResponse<UserProfilePayload>> {
    const user = await this.findUserOrThrow(userId);

    if (dto.avatarId !== null) {
      const mediaExists = await this.mediaRepository.findOne({
        where: { id: dto.avatarId },
      });

      if (!mediaExists) {
        throw new NotFoundException('Media asset not found for avatarId');
      }
    }

    const userWithOptionalAvatarId = user as User & {
      avatarId?: string | null;
    };

    if ('avatarId' in user) {
      userWithOptionalAvatarId.avatarId = dto.avatarId;
    } else {
      user.avatar = dto.avatarId;
    }

    const updatedUser = await this.usersRepository.save(user);
    const payload = await this.toProfilePayload(updatedUser);

    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Avatar updated successfully',
      payload,
      timestamp: new Date().toISOString(),
    };
  }

  async deleteProfile(userId: string): Promise<ApiResponse<null>> {
    const user = await this.findUserOrThrow(userId);

    const deleteResult = await this.usersRepository.delete(user.id);
    if (!deleteResult.affected) {
      throw new BadRequestException('Unable to delete profile');
    }

    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Profile deleted successfully',
      payload: null,
      timestamp: new Date().toISOString(),
    };
  }

  async toProfilePayload(user: User): Promise<UserProfilePayload> {
    const userWithOptionalAvatarId = user as User & {
      avatarId?: string | null;
    };
    const mediaId = userWithOptionalAvatarId.avatarId ?? user.avatar ?? null;
    const avatar = await this.mediaService.resolveMediaById(mediaId);

    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      middleName: user.middleName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      avatar,
      role: user.role,
    };
  }

  private async findUserOrThrow(userId: string): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }
}