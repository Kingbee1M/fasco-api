import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { ForgotPasswordDto } from '../auth/dto/forgot-password.dto';
import { LoginDto } from '../auth/dto/login.dto';
import { RegisterDto } from '../auth/dto/register.dto';
import { ResetPasswordDto } from '../auth/dto/reset-password.dto';
import {
  AuthService,
  type AuthSessionPayload,
  type AuthUserSummary,
} from '../auth/auth.service';
import { Role } from '../users/enums/role.enum';
import type { ApiResponse } from '../types/api-response.type';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { Request } from 'express';
import { ApiExampleResponse } from '../swagger/api-example-response.decorator';

@Controller('admin/auth')
@ApiTags('Admin Authentication')
export class AdminAuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiBody({
    type: LoginDto,
    examples: {
      adminLogin: {
        summary: 'Log in to an admin account',
        value: { email: 'admin@example.com', password: 'StrongPass123!' },
      },
    },
  })
  @ApiExampleResponse({
    status: 200,
    success: true,
    message: 'Login successful',
    payload: {
      user: {
        profileId: 'PRF12345678',
        firstName: 'Amina',
        lastName: 'Admin',
        middleName: null,
        email: 'admin@example.com',
        phoneNumber: '+2348012345678',
        avatar: null,
        role: 'admin',
      },
      tokens: {
        accessToken: 'access-token-example',
        refreshToken: 'refresh-token-example',
      },
    },
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  login(
    @Body() dto: LoginDto,
    @Req() request: Request,
  ): Promise<ApiResponse<AuthSessionPayload>> {
    return this.authService.login(dto, request.headers['user-agent'], [
      Role.ADMIN,
      Role.SUPERADMIN,
    ]);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiBody({
    type: ForgotPasswordDto,
    examples: {
      forgotPassword: {
        summary: 'Request an admin password reset code',
        value: { email: 'admin@example.com' },
      },
    },
  })
  @ApiExampleResponse({
    status: 200,
    success: true,
    message: 'Password reset code generated',
    payload: {
      email: 'admin@example.com',
      resetCode: '1234',
      expiresInMinutes: 15,
    },
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  forgotPassword(
    @Body() dto: ForgotPasswordDto,
  ): ReturnType<AuthService['forgotPassword']> {
    return this.authService.forgotPassword(dto, [Role.ADMIN, Role.SUPERADMIN]);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiBody({
    type: ResetPasswordDto,
    examples: {
      resetPassword: {
        summary: 'Reset an admin account password',
        value: { token: '1234', newPassword: 'NewStrongPass123!' },
      },
    },
  })
  @ApiExampleResponse({
    status: 200,
    success: true,
    message: 'Password has been reset successfully',
    payload: null,
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  resetPassword(
    @Body() dto: ResetPasswordDto,
  ): ReturnType<AuthService['resetPassword']> {
    return this.authService.resetPassword(dto, [Role.ADMIN, Role.SUPERADMIN]);
  }

  @Post('admins')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPERADMIN)
  @ApiBody({
    type: RegisterDto,
    examples: {
      admin: {
        summary: 'Create an administrator account',
        value: {
          firstName: 'Amina',
          lastName: 'Admin',
          email: 'admin@example.com',
          password: 'StrongPass123!',
          phoneNumber: '+2348012345678',
        },
      },
    },
  })
  @ApiExampleResponse(
    {
      status: 201,
      success: true,
      message: 'Admin account created successfully',
      payload: {
        profileId: 'PRF12345678',
        firstName: 'Amina',
        lastName: 'Admin',
        middleName: null,
        email: 'admin@example.com',
        phoneNumber: '+2348012345678',
        avatar: null,
        role: 'admin',
      },
      timestamp: '2026-12-24T09:15:19.687Z',
    },
    HttpStatus.CREATED,
  )
  createAdmin(@Body() dto: RegisterDto): Promise<ApiResponse<AuthUserSummary>> {
    return this.authService.createAdmin(dto);
  }
}
