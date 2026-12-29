import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Role } from '../users/enums/role.enum';
import { ProfileService } from '../profile/profile.service';
import type { UpdateAvatarDto } from '../profile/dto/update-avatar.dto';
import type { UpdateProfileDto } from '../profile/dto/update-profile.dto';

@Injectable()
export class AdminProfileService {
  constructor(
    @InjectRepository(User) private readonly usersRepository: Repository<User>,
    private readonly profileService: ProfileService,
  ) {}

  async getProfile(userId: string) {
    return this.profileService.getProfile(await this.ensureAdmin(userId));
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    return this.profileService.updateProfile(await this.ensureAdmin(userId), dto);
  }

  async updateAvatar(userId: string, dto: UpdateAvatarDto) {
    return this.profileService.updateAvatar(await this.ensureAdmin(userId), dto);
  }

  async deleteProfile(userId: string) {
    return this.profileService.deleteProfile(await this.ensureAdmin(userId));
  }

  private async ensureAdmin(userId: string): Promise<string> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user || ![Role.ADMIN, Role.SUPERADMIN].includes(user.role)) {
      throw new NotFoundException('Admin profile not found');
    }
    return user.id;
  }
}
