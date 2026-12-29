import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { StorefrontProductsService } from './storefront-products.service';
import { ApiExampleResponse } from '../../swagger/api-example-response.decorator';

const coverImageExample = {
  id: '550e8400-e29b-41d4-a716-446655440030',
  name: 'linen-cover.jpg',
  mimeType: 'image/jpeg',
  size: 24576,
  url: 'https://cdn.example.com/products/cover.jpg',
  createdAt: '2026-12-24T09:00:00.000Z',
};

const galleryImageExample = {
  id: '550e8400-e29b-41d4-a716-446655440031',
  name: 'linen-gallery.jpg',
  mimeType: 'image/jpeg',
  size: 32768,
  url: 'https://cdn.example.com/products/gallery-1.jpg',
  createdAt: '2026-12-24T09:00:00.000Z',
};

const productExample = {
  id: '550e8400-e29b-41d4-a716-446655440050',
  sku: 'SKU-LINEN-001',
  title: 'Relaxed Linen Overshirt',
  description: 'Breathable woven shirt for warm weather.',
  priceInKobo: 1200000,
  numberInStock: 25,
  coverImage: coverImageExample,
  gallery: [galleryImageExample],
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
};

@ApiTags('Storefront Products')
@Controller('products')
export class StorefrontProductsController {
  constructor(
    private readonly storefrontProductsService: StorefrontProductsService,
  ) {}

  @Get()
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'tag', required: false, type: String })
  @ApiQuery({
    name: 'color',
    required: false,
    type: String,
    description: 'Filter by color name or hex code',
  })
  @ApiQuery({ name: 'inStock', required: false, type: Boolean })
  @ApiOperation({ summary: 'Browse active storefront products' })
  @ApiExampleResponse([productExample])
  findAll(
    @Query('search') search?: string,
    @Query('tag') tag?: string,
    @Query('color') color?: string,
    @Query('inStock') inStock?: string,
  ) {
    return this.storefrontProductsService.findAll({
      search,
      tag,
      color,
      inStock: inStock === 'true',
    });
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Get active product details for the storefront' })
  @ApiExampleResponse(productExample)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.storefrontProductsService.findOne(id);
  }
}
