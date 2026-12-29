import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Role } from '../users/enums/role.enum';
import { generateProfileId } from '../users/utils/profile-id.util';
import { AuthSession } from './entities/auth-session.entity';

@Injectable()
export class InitialSuperadminService implements OnApplicationBootstrap {
  private readonly logger = new Logger(InitialSuperadminService.name);

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(AuthSession)
    private readonly authSessionRepository: Repository<AuthSession>,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const existingSuperadmin = await this.usersRepository.findOne({
      where: { role: Role.SUPERADMIN },
    });

    if (existingSuperadmin) {
      return;
    }

    const firstName = this.configService.get<string>('SUPERADMIN_FIRST_NAME');
    const lastName = this.configService.get<string>('SUPERADMIN_LAST_NAME');
    const email = this.configService
      .get<string>('SUPERADMIN_EMAIL')
      ?.trim()
      .toLowerCase();
    const phoneNumber = this.configService
      .get<string>('SUPERADMIN_PHONE_NUMBER')
      ?.trim();
    const password = this.configService.get<string>('SUPERADMIN_PASSWORD');

    if (!firstName || !lastName || !email || !phoneNumber || !password) {
      this.logger.warn(
        'No superadmin exists. Set SUPERADMIN_FIRST_NAME, SUPERADMIN_LAST_NAME, SUPERADMIN_EMAIL, SUPERADMIN_PHONE_NUMBER, and SUPERADMIN_PASSWORD to create the initial account.',
      );
      return;
    }

    const conflictingUser = await this.usersRepository.findOne({
      where: [{ email }, { phoneNumber }],
    });

    if (conflictingUser) {
      this.logger.error(
        'Cannot create initial superadmin: the configured email or phone number already belongs to another user.',
      );
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = this.usersRepository.create({
      profileId: generateProfileId('PRF', 8),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      middleName: null,
      email,
      phoneNumber,
      avatar: null,
      role: Role.SUPERADMIN,
    });

    await this.usersRepository.manager.transaction(async (manager) => {
      const savedUser = await manager.save(User, user);
      await manager.save(
        AuthSession,
        manager.create(AuthSession, {
          userId: savedUser.id,
          device: 'initial-superadmin',
          passwordHash,
          refreshTokenHash: null,
          isRevoked: true,
          lastUsedAt: null,
        }),
      );
    });

    this.logger.log(`Created initial superadmin account for ${email}.`);
  }
}
