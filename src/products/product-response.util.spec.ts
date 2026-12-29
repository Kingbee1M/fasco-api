import type { MediaResponseDto } from '../media/media.service';
import type { Product } from './entities/product.entity';
import { formatProductResponse } from './product-response.util';

describe('formatProductResponse', () => {
  it('expands known image references and returns null for unresolved references', () => {
    const coverImage: MediaResponseDto = {
      id: '550e8400-e29b-41d4-a716-446655440030',
      name: 'cover.jpg',
      mimeType: 'image/jpeg',
      size: 24576,
      url: 'https://cdn.example.com/cover.jpg',
      createdAt: new Date('2026-12-24T09:00:00.000Z'),
    };
    const product: Product = {
      id: '550e8400-e29b-41d4-a716-446655440050',
      sku: 'SKU-LINEN-001',
      title: 'Relaxed Linen Overshirt',
      description: null,
      priceInKobo: 1200000,
      numberInStock: 25,
      coverImage: coverImage.id,
      gallery: [coverImage.id, 'https://cdn.example.com/untracked.jpg'],
      variation: null,
      colors: [],
      tags: [],
      createdBy: 'Amina Admin',
      createdAt: new Date('2026-12-24T09:00:00.000Z'),
      deletedAt: null,
    };
    const mediaByReference = new Map([[coverImage.id, coverImage]]);

    const response = formatProductResponse(product, [], mediaByReference);

    expect(response.coverImage).toEqual(coverImage);
    expect(response.gallery).toEqual([coverImage, null]);
  });
});
