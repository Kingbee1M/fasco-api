import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ApiResponse,
  HealthCheckPayload,
} from "./types/api-response.type"

@Injectable()
export class AppService {
  getHello(): ApiResponse<HealthCheckPayload> {
    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Fasco API is running smoothly',
      payload: {
        service: 'fasco-api',
        environment: process.env.NODE_ENV ?? 'development',
        uptime: Math.floor(process.uptime()),
      },
      timestamp: new Date().toISOString(),
    };
  }
}