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
import { Repository } from 'typeorm';
import type { ApiResponse } from '../types/api-response.type';
import { User } from '../users/entities/user.entity';
import { Role } from '../users/enums/role.enum';
import type { ForgotPasswordDto } from './dto/forgot-password.dto';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { ResetPasswordDto } from './dto/reset-password.dto';
import type { AuthTokens, JwtPayload } from './types/jwt-payload.type';

export interface AuthUserSummary {
  id: string;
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
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<ApiResponse<AuthSessionPayload>> {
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

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const newUser = this.usersRepository.create({
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      middleName: dto.middleName?.trim() || null,
      email: normalizedEmail,
      phoneNumber: normalizedPhone,
      password: hashedPassword,
      avatar: dto.avatar?.trim() || null,
      role: Role.CUSTOMER,
    });

    const savedUser = await this.usersRepository.save(newUser);
    const tokens = await this.generateTokens(savedUser);
    await this.storeRefreshToken(savedUser.id, tokens.refreshToken);

    return {
      status: HttpStatus.CREATED,
      success: true,
      message: 'Registration successful',
      payload: {
        user: this.toUserSummary(savedUser),
        tokens,
      },
      timestamp: new Date().toISOString(),
    };
  }

  async login(dto: LoginDto): Promise<ApiResponse<AuthSessionPayload>> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email: normalizedEmail })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.generateTokens(user);
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Login successful',
      payload: {
        user: this.toUserSummary(user),
        tokens,
      },
      timestamp: new Date().toISOString(),
    };
  }

  async logout(userId: string): Promise<ApiResponse<null>> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    await this.usersRepository.update(userId, { refreshToken: null });

    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Logged out successfully',
      payload: null,
      timestamp: new Date().toISOString(),
    };
  }

  async getProfile(userId: string): Promise<ApiResponse<AuthUserSummary>> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Profile retrieved successfully',
      payload: this.toUserSummary(user),
      timestamp: new Date().toISOString(),
    };
  }

  async forgotPassword(
    dto: ForgotPasswordDto,
  ): Promise<
    ApiResponse<{ email: string; resetCode: string; expiresInMinutes: number }>
  > {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const user = await this.usersRepository.findOne({
      where: { email: normalizedEmail },
    });

    if (!user) {
      throw new NotFoundException('No user found with that email address');
    }

    const resetCode = crypto.randomInt(1000, 10000).toString();
    const hashedToken = this.hashToken(resetCode);

    const expiresInMinutes = 15;
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpiresAt = new Date(
      Date.now() + expiresInMinutes * 60 * 1000,
    );

    await this.usersRepository.save(user);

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

  async resetPassword(dto: ResetPasswordDto): Promise<ApiResponse<null>> {
    const hashedToken = this.hashToken(dto.token.trim());

    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.resetPasswordToken')
      .addSelect('user.resetPasswordExpiresAt')
      .where('user.resetPasswordToken = :token', { token: hashedToken })
      .getOne();

    if (
      !user ||
      !user.resetPasswordExpiresAt ||
      user.resetPasswordExpiresAt.getTime() < Date.now()
    ) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    user.password = await bcrypt.hash(dto.newPassword, 10);
    user.resetPasswordToken = null;
    user.resetPasswordExpiresAt = null;

    await this.usersRepository.save(user);

    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Password has been reset successfully',
      payload: null,
      timestamp: new Date().toISOString(),
    };
  }

  private async generateTokens(user: User): Promise<AuthTokens> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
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

    return { accessToken, refreshToken };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private async storeRefreshToken(
    userId: string,
    refreshToken: string,
  ): Promise<void> {
    const hashedRefreshToken = this.hashToken(refreshToken);
    await this.usersRepository.update(userId, {
      refreshToken: hashedRefreshToken,
    });
  }

  private toUserSummary(user: User): AuthUserSummary {
    return {
      id: user.id,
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