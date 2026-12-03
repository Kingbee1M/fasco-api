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
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { ApiResponse } from '../types/api-response.type';
import { MediaService, type MediaResponseDto } from './media.service';

@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  @HttpCode(HttpStatus.CREATED)
  upload(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ApiResponse<MediaResponseDto>> {
    return this.mediaService.uploadFile(file);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiResponse<MediaResponseDto>> {
    return this.mediaService.getMediaById(id);
  }
}