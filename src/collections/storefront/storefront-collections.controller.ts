import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { CollectionsService } from '../collections.service';
import { ApiExampleResponse } from '../../swagger/api-example-response.decorator';

const productCoverImageExample = {
  id: '550e8400-e29b-41d4-a716-446655440030',
  name: 'linen-cover.jpg',
  mimeType: 'image/jpeg',
  size: 24576,
  url: 'https://cdn.example.com/products/cover.jpg',
  createdAt: '2026-12-24T09:00:00.000Z',
};

const productGalleryImageExample = {
  id: '550e8400-e29b-41d4-a716-446655440031',
  name: 'linen-gallery.jpg',
  mimeType: 'image/jpeg',
  size: 32768,
  url: 'https://cdn.example.com/products/gallery-1.jpg',
  createdAt: '2026-12-24T09:00:00.000Z',
};

const collectionExample = {
  id: '550e8400-e29b-41d4-a716-446655440080',
  title: 'Lagos Resort Drop',
  description: 'Lightweight pieces curated for warm days and coastal trips.',
  coverImage: {
    id: '550e8400-e29b-41d4-a716-446655440035',
    name: 'resort-cover.jpg',
    mimeType: 'image/jpeg',
    size: 24576,
    url: 'https://cdn.example.com/collections/resort-cover.jpg',
    createdAt: '2026-12-24T09:00:00.000Z',
  },
  themeId: '550e8400-e29b-41d4-a716-446655440010',
  theme: {
    id: '550e8400-e29b-41d4-a716-446655440010',
    name: 'Summer Linen Edit',
    themeColorId: '550e8400-e29b-41d4-a716-446655440014',
    themeColor: {
      id: '550e8400-e29b-41d4-a716-446655440014',
      name: 'Midnight Navy',
      hex: '#333673',
    },
  },
  productsCount: 1,
  products: [
    {
      id: '550e8400-e29b-41d4-a716-446655440050',
      sku: 'SKU-LINEN-001',
      title: 'Relaxed Linen Overshirt',
      description: 'Breathable woven shirt for warm weather.',
      priceInKobo: 1200000,
      numberInStock: 25,
      coverImage: productCoverImageExample,
      gallery: [productGalleryImageExample],
      variation: {
        color: true,
        colorValues: ['#333673'],
        size: true,
        sizeValues: ['XL', 'SM'],
      },
      colorVariantNames: ['Midnight Navy'],
      colors: [],
      tags: [],
      createdBy: 'Amina Admin',
      createdAt: '2026-12-24T09:00:00.000Z',
      deletedAt: null,
    },
  ],
  createdAt: '2026-12-24T09:00:00.000Z',
  deletedAt: null,
};

@ApiTags('Storefront Collections')
@Controller('collections')
export class StorefrontCollectionsController {
  constructor(private readonly collectionsService: CollectionsService) {}

  @Get()
  @ApiOperation({
    summary: 'List active storefront collections with themes and products',
  })
  @ApiExampleResponse([collectionExample])
  findAll() {
    return this.collectionsService.findAllCollections(false);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOperation({
    summary: 'Get a single collection and its assigned products',
  })
  @ApiExampleResponse(collectionExample)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.collectionsService.findOneCollection(id, false);
  }
}
