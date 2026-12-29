import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';
import { ApiExampleResponse } from './swagger/api-example-response.decorator';
import type {
  ApiResponse,
  HealthCheckPayload,
} from './types/api-response.type';

@Controller()
@ApiTags('Health')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiExampleResponse({
    status: 200,
    success: true,
    message: 'Fasco API is running smoothly',
    payload: {
      service: 'fasco-api',
      environment: 'development',
      uptime: 123,
    },
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  getHello(): ApiResponse<HealthCheckPayload> {
    return this.appService.getHello();
  }
}
