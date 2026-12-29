import type { Role } from '../../users/enums/role.enum';

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  sessionId: string;
  device?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}