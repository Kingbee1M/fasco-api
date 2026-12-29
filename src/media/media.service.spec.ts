import { NotFoundException } from '@nestjs/common';
import type { v2 as CloudinaryType } from 'cloudinary';
import type { Repository } from 'typeorm';
import type { Media } from './entities/media.entity';
import { MediaService } from './media.service';

jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));

describe('MediaService', () => {
  let service: MediaService;
  let mediaRepository: Pick<Repository<Media>, 'find'>;

  beforeEach(() => {
    mediaRepository = {
      find: jest.fn(),
    };
    service = new MediaService(
      mediaRepository as unknown as Repository<Media>,
      {} as unknown as typeof CloudinaryType,
    );
  });

  it('resolves media by ID and exact legacy URL while leaving unknown references absent', async () => {
    const idMedia = {
      id: '550e8400-e29b-41d4-a716-446655440030',
      name: 'cover.jpg',
      mimeType: 'image/jpeg',
      size: 24576,
      url: 'https://cdn.example.com/cover.jpg',
      providerId: null,
      createdAt: new Date('2026-12-24T09:00:00.000Z'),
    };
    const legacyMedia = {
      ...idMedia,
      id: '550e8400-e29b-41d4-a716-446655440031',
      url: 'https://cdn.example.com/legacy.jpg',
    };
    jest
      .spyOn(mediaRepository, 'find')
      .mockResolvedValue([idMedia, legacyMedia]);

    const mediaByReference = await service.resolveMediaMap([
      idMedia.id,
      legacyMedia.url,
      'https://cdn.example.com/untracked.jpg',
    ]);

    expect(mediaByReference.get(idMedia.id)?.id).toBe(idMedia.id);
    expect(mediaByReference.get(legacyMedia.url)?.id).toBe(legacyMedia.id);
    expect(mediaByReference.has('https://cdn.example.com/untracked.jpg')).toBe(
      false,
    );
  });

  it('rejects IDs that do not refer to stored media', async () => {
    jest.spyOn(mediaRepository, 'find').mockResolvedValue([]);

    await expect(
      service.assertMediaIdsExist(['550e8400-e29b-41d4-a716-446655440099']),
    ).rejects.toThrow(NotFoundException);
  });
});
