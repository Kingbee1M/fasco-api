import {
  BadRequestException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isUUID } from 'class-validator';
import type { UploadApiResponse, v2 as CloudinaryType } from 'cloudinary';
import { In, Repository } from 'typeorm';
import type { ApiResponse } from '../types/api-response.type';
import { Media } from './entities/media.entity';
import { CLOUDINARY } from './media.constants';

export interface UploadedMediaFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface MediaResponseDto {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  url: string;
  createdAt: Date;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(Media)
    private readonly mediaRepository: Repository<Media>,
    @Inject(CLOUDINARY)
    private readonly cloudinaryClient: typeof CloudinaryType,
  ) {}

  async uploadFile(
    file: UploadedMediaFile,
  ): Promise<ApiResponse<MediaResponseDto>> {
    if (!file) {
      throw new BadRequestException('Media file is required');
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException(
        'File exceeds maximum allowed size of 10MB',
      );
    }

    const uploadResult = await this.uploadBufferToCloudinary(file);

    const media = this.mediaRepository.create({
      name: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      url: uploadResult.secure_url,
      providerId: uploadResult.public_id,
    });

    const saved = await this.mediaRepository.save(media);

    return {
      status: HttpStatus.CREATED,
      success: true,
      message: 'Media uploaded successfully',
      payload: this.toMediaResponse(saved),
      timestamp: new Date().toISOString(),
    };
  }

  async getMediaById(id: string): Promise<ApiResponse<MediaResponseDto>> {
    const media = await this.mediaRepository.findOne({ where: { id } });

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    return {
      status: HttpStatus.OK,
      success: true,
      message: 'Media retrieved successfully',
      payload: this.toMediaResponse(media),
      timestamp: new Date().toISOString(),
    };
  }

  async resolveMediaById(id: string | null): Promise<MediaResponseDto | null> {
    if (!id) {
      return null;
    }

    const media = await this.mediaRepository.findOne({ where: { id } });
    return media ? this.toMediaResponse(media) : null;
  }

  async resolveMediaMap(
    references: string[],
  ): Promise<Map<string, MediaResponseDto>> {
    const uniqueReferences = [...new Set(references.filter(Boolean))];
    const map = new Map<string, MediaResponseDto>();

    if (uniqueReferences.length === 0) {
      return map;
    }

    const mediaIds = uniqueReferences.filter((reference) =>
      isUUID(reference, '4'),
    );
    const legacyUrls = uniqueReferences.filter(
      (reference) => !isUUID(reference, '4'),
    );
    const records = await this.mediaRepository.find({
      where: [
        ...(mediaIds.length > 0 ? [{ id: In(mediaIds) }] : []),
        ...(legacyUrls.length > 0 ? [{ url: In(legacyUrls) }] : []),
      ],
      order: { createdAt: 'DESC' },
    });

    for (const record of records) {
      const response = this.toMediaResponse(record);
      map.set(record.id, response);
      if (!map.has(record.url)) {
        map.set(record.url, response);
      }
    }

    return map;
  }

  async assertMediaIdsExist(ids: string[]): Promise<void> {
    const uniqueIds = [...new Set(ids.filter(Boolean))];
    if (uniqueIds.length === 0) {
      return;
    }
    if (uniqueIds.some((id) => !isUUID(id, '4'))) {
      throw new BadRequestException('Media IDs must be valid UUIDs');
    }

    const records = await this.mediaRepository.find({
      where: { id: In(uniqueIds) },
      select: { id: true },
    });

    if (records.length !== uniqueIds.length) {
      throw new NotFoundException('One or more media IDs were not found');
    }
  }

  private uploadBufferToCloudinary(
    file: UploadedMediaFile,
  ): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const stream = this.cloudinaryClient.uploader.upload_stream(
        {
          folder: 'fasco',
          resource_type: 'auto',
        },
        (error, result) => {
          if (error || !result) {
            reject(
              error ?? new BadRequestException('Failed to upload media to CDN'),
            );
            return;
          }
          resolve(result);
        },
      );

      stream.end(file.buffer);
    });
  }

  private toMediaResponse(media: Media): MediaResponseDto {
    return {
      id: media.id,
      name: media.name,
      mimeType: media.mimeType,
      size: Number(media.size),
      url: media.url,
      createdAt: media.createdAt,
    };
  }
}
