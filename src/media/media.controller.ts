import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { ApiResponse } from '../types/api-response.type';
import {
  MediaService,
  type MediaResponseDto,
  type UploadedMediaFile,
} from './media.service';
import { ApiExampleResponse } from '../swagger/api-example-response.decorator';

@Controller('media')
@UseGuards(JwtAuthGuard)
@ApiTags('Media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  @HttpCode(HttpStatus.CREATED)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiExampleResponse(
    {
      status: 201,
      success: true,
      message: 'Media uploaded successfully',
      payload: {
        id: '550e8400-e29b-41d4-a716-446655440030',
        name: 'linen-shirt.jpg',
        mimeType: 'image/jpeg',
        size: 24576,
        url: 'https://cdn.example.com/products/linen-shirt.jpg',
        createdAt: '2026-12-24T09:00:00.000Z',
      },
      timestamp: '2026-12-24T09:15:19.687Z',
    },
    HttpStatus.CREATED,
  )
  upload(
    @UploadedFile() file: UploadedMediaFile,
  ): Promise<ApiResponse<MediaResponseDto>> {
    return this.mediaService.uploadFile(file);
  }

  @Get(':id')
  @ApiExampleResponse({
    status: 200,
    success: true,
    message: 'Media retrieved successfully',
    payload: {
      id: '550e8400-e29b-41d4-a716-446655440030',
      name: 'linen-shirt.jpg',
      mimeType: 'image/jpeg',
      size: 24576,
      url: 'https://cdn.example.com/products/linen-shirt.jpg',
      createdAt: '2026-12-24T09:00:00.000Z',
    },
    timestamp: '2026-12-24T09:15:19.687Z',
  })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiResponse<MediaResponseDto>> {
    return this.mediaService.getMediaById(id);
  }
}
