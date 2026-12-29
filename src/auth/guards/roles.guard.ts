import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { jwtDecode } from 'jwt-decode';
import type { Role } from '../../users/enums/role.enum';
import { Role as UserRole } from '../../users/enums/role.enum';
import { ROLES_KEY } from '../decorators/roles.decorator';
import type { JwtPayload } from '../types/jwt-payload.type';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or malformed authorization token');
    }

    const token = authHeader.slice(7).trim();

    try {
      const decoded = jwtDecode<JwtPayload>(token);

      const hasRequiredRole = requiredRoles.some((role) =>
        role === UserRole.ADMIN
          ? decoded.role === UserRole.ADMIN || decoded.role === UserRole.SUPERADMIN
          : decoded.role === role,
      );

      if (!decoded?.role || !hasRequiredRole) {
        throw new UnauthorizedException(
          'You do not have permission to access this resource',
        );
      }

      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid token payload');
    }
  }
}
