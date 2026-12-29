import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Request } from 'express';
import { jwtDecode } from 'jwt-decode';
import { Repository } from 'typeorm';
import { AuthSession } from '../entities/auth-session.entity';
import type { JwtPayload } from '../types/jwt-payload.type';

@Injectable()
export class DeviceGuard implements CanActivate {
  constructor(
    @InjectRepository(AuthSession)
    private readonly authSessionRepository: Repository<AuthSession>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or malformed authorization token');
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwtDecode<JwtPayload>(token);

    if (!decoded?.sub || !decoded?.sessionId) {
      throw new UnauthorizedException('Token is missing session context');
    }

    const session = await this.authSessionRepository.findOne({
      where: { id: decoded.sessionId, userId: decoded.sub },
    });

    if (!session || session.isRevoked) {
      throw new UnauthorizedException('Session has expired or been revoked');
    }

    const headerDevice = request.headers['x-device-name'];
    const incomingDevice = (
      Array.isArray(headerDevice)
        ? headerDevice[0]
        : headerDevice || request.headers['user-agent'] || 'unknown-device'
    ).trim();

    if (session.device !== incomingDevice) {
      throw new UnauthorizedException(
        'Token does not match the device registered for this session',
      );
    }

    await this.authSessionRepository.update(session.id, {
      lastUsedAt: new Date(),
    });

    return true;
  }
}