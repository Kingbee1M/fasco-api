import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { IsNull, Not, Repository } from 'typeorm';
import type { ApiResponse } from '../types/api-response.type';
import { User } from '../users/entities/user.entity';
import { Role } from '../users/enums/role.enum';
import { generateProfileId } from '../users/utils/profile-id.util';
import type { ForgotPasswordDto } from './dto/forgot-password.dto';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { ResetPasswordDto } from './dto/reset-password.dto';
import { AuthSession } from './entities/auth-session.entity';
import type { AuthTokens, JwtPayload } from './types/jwt-payload.type';

export interface AuthUserSummary {
  profileId: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  email: string;
  phoneNumber: string;
  avatar: string | null;
  role: Role;
}

export interface AuthSessionPayload {
  user: AuthUserSummary;
  tokens: AuthTokens;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(AuthSession)
    private readonly authSessionRepository: Repository<AuthSession>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(
    dto: RegisterDto,
    userAgent?: string,
  ): Promise<ApiResponse<AuthSessionPayload>> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const normalizedPhone = dto.phoneNumber.trim();

    const existingUser = await this.usersRepository.findOne({
      where: [{ email: normalizedEmail }, { phoneNumber: normalizedPhone }],
    });

    if (existingUser) {
      throw new ConflictException(
        'A user with that email or phone number already exists',
      );
    }

    const profileId = await this.createUniqueProfileId();
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const newUser = this.usersRepository.create({
      profileId,
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      middleName: dto.middleName?.trim() || null,
      email: normalizedEmail,
      phoneNumber: normalizedPhone,
      avatar: dto.avatar?.trim() || null,
      role: Role.CUSTOMER,
    });

    const savedUser = await this.usersRepository.save(newUser);
    const deviceLabel = this.resolveDeviceLabel(dto.device, userAgent);
    const sessionPayload = await this.createSessionAndTokens(
      savedUser,
      hashedPassword,
      deviceLabel,
    );

    return {
      status: HttpStatus.CREATED,
      success: true,
      message: 'Registration successful',
      payload: sessionPayload,
      timestamp: new Date().toISOString(),
    };
  }

  async createAdmin(
    dto: RegisterDto,
  ): Promise<ApiResponse<AuthUserSummary>> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const normalizedPhone = dto.phoneNumber.trim();
    const existingUser = await this.usersRepository.findOne({
      where: [{ email: normalizedEmail }, { phoneNumber: normalizedPhone }],
    });

    if (existingUser) {
      throw new ConflictException(
        'A user with that email or phone number already exists',
      );
    }

    const profileId = await this.createUniqueProfileId();
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.usersRepository.create({
      profileId,
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      middleName: dto.middleName?.trim() || null,
      email: normalizedEmail,
      phoneNumber: normalizedPhone,
      avatar: dto.avatar?.trim() || null,
      role: Role.ADMIN,
    });

    const savedUser = await this.usersRepository.manager.transaction(
      async (manager) => {
        const createdUser = await manager.save(User, user);
        await manager.save(
          AuthSession,
          manager.create(AuthSession, {
            userId: createdUser.id,
            device: 'admin-account-created',
            passwordHash,
            refreshTokenHash: null,
            isRevoked: true,
            lastUsedAt: null,
          }),
        );
        return createdUser;
      },
    );

    return {
      status: HttpStatus.CREATED,
      success: true,
      message: 'Admin account created successfully',
      payload: this.toUserSummary(savedUser),
      timestamp: new Date().toISOString(),
    };
  }

  async login(
    dto: LoginDto,
    userAgent?: string,
    allowedRoles: Role[] = [Role.CUSTOMER],
  ): Promise<ApiResponse<AuthSessionPayload>> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const user = await this.usersRepository.findOne({
      where: { email: normalizedEmail },
    });

    if (!user || !allowedRoles.includes(user.role)) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const credentialSession = await this.authSessionRepository
      .createQueryBuilder('session')
      .addSelect('session.passwordHash')
      .where('session.userId = :userId', { userId: user.id })
      .orderBy('session.createdAt', 'DESC')
      .getOne();

    if (!credentialSession?.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      credentialSession.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const deviceLabel = this.resolveDeviceLabel(dto.device, userAgent);
    const sessionPayload = await this.createSessionAndTokens(
      user,
      credentialSession.passwordHash,
      deviceLabel,
    );

    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Login successful',
      payload: sessionPayload,
      timestamp: new Date().toISOString(),
    };
  }

  async logout(
    userId: string,
    sessionId?: string,
  ): Promise<ApiResponse<null>> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (sessionId) {
      await this.authSessionRepository.update(
        { id: sessionId, userId },
        { isRevoked: true, refreshTokenHash: null },
      );
    } else {
      await this.authSessionRepository.update(
        { userId, isRevoked: false },
        { isRevoked: true, refreshTokenHash: null },
      );
    }

    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Logged out successfully',
      payload: null,
      timestamp: new Date().toISOString(),
    };
  }

  async forgotPassword(
    dto: ForgotPasswordDto,
    allowedRoles: Role[] = [Role.CUSTOMER],
  ): Promise<
    ApiResponse<{ email: string; resetCode: string; expiresInMinutes: number }>
  > {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const user = await this.usersRepository.findOne({
      where: { email: normalizedEmail },
    });

    if (!user || !allowedRoles.includes(user.role)) {
      throw new NotFoundException('No user found with that email address');
    }

    const resetCode = crypto.randomInt(1000, 10000).toString();
    const hashedCode = this.hashToken(resetCode);
    const expiresInMinutes = 15;
    const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

    const latestSession = await this.authSessionRepository.findOne({
      where: { userId: user.id },
      order: { createdAt: 'DESC' },
    });

    if (latestSession) {
      await this.authSessionRepository.update(latestSession.id, {
        resetPasswordCodeHash: hashedCode,
        resetPasswordExpiresAt: expiresAt,
      });
    } else {
      const recoverySession = this.authSessionRepository.create({
        userId: user.id,
        device: 'password-reset',
        passwordHash: '',
        resetPasswordCodeHash: hashedCode,
        resetPasswordExpiresAt: expiresAt,
        isRevoked: true,
      });
      await this.authSessionRepository.save(recoverySession);
    }

    // Email sending is skipped/deferred here because Render blocks SMTP on free tiers;
    // resetCode is returned directly in the response for development/testing.
    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Password reset code generated',
      payload: {
        email: user.email,
        resetCode,
        expiresInMinutes,
      },
      timestamp: new Date().toISOString(),
    };
  }

  async resetPassword(
    dto: ResetPasswordDto,
    allowedRoles: Role[] = [Role.CUSTOMER],
  ): Promise<ApiResponse<null>> {
    const hashedCode = this.hashToken(dto.token.trim());
    const now = new Date();

    const matchedSession = await this.authSessionRepository
      .createQueryBuilder('session')
      .addSelect('session.resetPasswordCodeHash')
      .addSelect('session.resetPasswordExpiresAt')
      .where('session.resetPasswordCodeHash = :codeHash', {
        codeHash: hashedCode,
      })
      .andWhere('session.resetPasswordExpiresAt > :now', { now })
      .getOne();

    if (!matchedSession) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const user = await this.usersRepository.findOne({
      where: { id: matchedSession.userId },
    });
    if (!user || !allowedRoles.includes(user.role)) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const newPasswordHash = await bcrypt.hash(dto.newPassword, 10);

    await this.authSessionRepository.update(
      { userId: matchedSession.userId, passwordHash: Not(IsNull()) },
      { passwordHash: newPasswordHash },
    );

    await this.authSessionRepository.update(
      { userId: matchedSession.userId },
      {
        resetPasswordCodeHash: null,
        resetPasswordExpiresAt: null,
      },
    );

    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Password has been reset successfully',
      payload: null,
      timestamp: new Date().toISOString(),
    };
  }

  private async createUniqueProfileId(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateProfileId('PRF', 8);
      const exists = await this.usersRepository.findOne({
        where: { profileId: candidate },
      });
      if (!exists) {
        return candidate;
      }
    }
    return generateProfileId('PRF', 10);
  }

  private resolveDeviceLabel(
    explicitDevice?: string,
    userAgent?: string,
  ): string {
    const cleaned = explicitDevice?.trim();
    if (cleaned) {
      return cleaned;
    }
    return userAgent?.trim() || 'unknown-device';
  }

  private async createSessionAndTokens(
    user: User,
    passwordHash: string,
    deviceLabel: string,
  ): Promise<AuthSessionPayload> {
    const session = this.authSessionRepository.create({
      userId: user.id,
      device: deviceLabel,
      passwordHash,
      refreshTokenHash: null,
      isRevoked: false,
      lastUsedAt: new Date(),
    });
    const savedSession = await this.authSessionRepository.save(session);

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      sessionId: savedSession.id,
      device: deviceLabel,
    };

    const accessExpiresIn =
      this.configService.get<string>('JWT_ACCESS_EXPIRES_IN') ?? '20m';
    const refreshSecret = this.configService.getOrThrow<string>(
      'JWT_REFRESH_SECRET',
    );
    const refreshExpiresIn =
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '7d';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        expiresIn: accessExpiresIn as never,
      }),
      this.jwtService.signAsync(payload, {
        secret: refreshSecret,
        expiresIn: refreshExpiresIn as never,
      }),
    ]);

    savedSession.refreshTokenHash = this.hashToken(refreshToken);
    await this.authSessionRepository.save(savedSession);

    return {
      user: this.toUserSummary(user),
      tokens: { accessToken, refreshToken },
    };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private toUserSummary(user: User): AuthUserSummary {
    return {
      profileId: user.profileId,
      firstName: user.firstName,
      lastName: user.lastName,
      middleName: user.middleName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      avatar: user.avatar,
      role: user.role,
    };
  }
}
