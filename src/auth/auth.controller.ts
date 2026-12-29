import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import type { ApiResponse } from '../types/api-response.type';
import { Role } from '../users/enums/role.enum';
import {
  AuthService,
  type AuthSessionPayload,
  type AuthUserSummary,
} from './auth.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import {
  type AuthenticatedRequest,
  JwtAuthGuard,
} from './guards/jwt-auth.guard';
import { ApiExampleResponse } from '../swagger/api-example-response.decorator';

@Controller('auth')
@ApiTags('Authentication')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiBody({
    type: RegisterDto,
    examples: {
      registration: {
        summary: 'Register a customer account',
        value: {
          firstName: 'Idris',
          lastName: 'Babatunde',
          middleName: 'Oluwaseun',
          email: 'idris@example.com',
          password: 'StrongPass123!',
          phoneNumber: '+2348012345678',
          avatar: 'https://cdn.example.com/avatars/idris.jpg',
          device: 'Windows Chrome',
        },
      },
    },
  })
  @ApiExampleResponse(
    {
      status: 201,
      success: true,
      message: 'Registration successful',
      payload: {
        user: {
          profileId: 'PRF12345678',
          firstName: 'Idris',
          lastName: 'Babatunde',
          middleName: 'Oluwaseun',
          email: 'idris@example.com',
          phoneNumber: '+2348012345678',
          avatar: null,
          role: 'customer',
        },
        tokens: {
          accessToken: 'access-token-example',
          refreshToken: 'refresh-token-example',
        },
      },
      timestamp: '2026-12-24T09:15:19.687Z',
    },
    HttpStatus.CREATED,
  )
  register(@Body() dto: RegisterDto): Promise<ApiResponse<AuthSessionPayload>> {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiBody({
    type: LoginDto,
    examples: {
      login: {
        summary: 'Log in to an existing customer account',
        value: {
          email: 'idris@example.com',
          password: 'StrongPass123!',
          device: 'Windows Chrome',
        },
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
        firstName: 'Idris',
        lastName: 'Babatunde',
        middleName: null,
        email: 'idris@example.com',
        phoneNumber: '+2348012345678',
        avatar: null,
        role: 'customer',
      },
      tokens: {
        accessToken: 'access-token-example',
        refreshToken: 'refresh-token-example',
      },
    },
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  login(@Body() dto: LoginDto): Promise<ApiResponse<AuthSessionPayload>> {
    return this.authService.login(dto, undefined, [Role.CUSTOMER]);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiExampleResponse({
    status: 200,
    success: true,
    message: 'Logged out successfully',
    payload: null,
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  logout(@Req() req: AuthenticatedRequest): Promise<ApiResponse<null>> {
    return this.authService.logout(req.user.sub);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiBody({
    type: ForgotPasswordDto,
    examples: {
      forgotPassword: {
        summary: 'Request a password reset code',
        value: { email: 'idris@example.com' },
      },
    },
  })
  @ApiExampleResponse({
    status: 200,
    success: true,
    message: 'Password reset code generated',
    payload: {
      email: 'idris@example.com',
      resetCode: '1234',
      expiresInMinutes: 15,
    },
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  forgotPassword(
    @Body() dto: ForgotPasswordDto,
  ): Promise<
    ApiResponse<{ email: string; resetCode: string; expiresInMinutes: number }>
  > {
    return this.authService.forgotPassword(dto);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiBody({
    type: ResetPasswordDto,
    examples: {
      resetPassword: {
        summary: 'Set a new password with the reset code',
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
  resetPassword(@Body() dto: ResetPasswordDto): Promise<ApiResponse<null>> {
    return this.authService.resetPassword(dto);
  }
}
