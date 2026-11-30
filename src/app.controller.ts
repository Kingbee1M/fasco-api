import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import type {
  ApiResponse,
  HealthCheckPayload,
} from './types/api-response.type';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): ApiResponse<HealthCheckPayload> {
    return this.appService.getHello();
  }
}