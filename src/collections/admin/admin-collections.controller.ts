import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Role } from '../../users/enums/role.enum';
import { DeviceGuard } from '../../auth/guards/device.guard';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { CollectionsService } from '../collections.service';
import { AssignCollectionProductsDto } from '../dto/assign-collection-products.dto';
import { CreateCollectionDto } from '../dto/create-collection.dto';
import { CreateThemeDto } from '../dto/create-theme.dto';
import { UpdateCollectionDto } from '../dto/update-collection.dto';
import { ApiExampleResponse } from '../../swagger/api-example-response.decorator';

const colorExample = {
  id: '550e8400-e29b-41d4-a716-446655440014',
  name: 'Midnight Navy',
  hex: '#333673',
};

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

const productExample = {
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
    themeColor: colorExample,
  },
  productsCount: 1,
  products: [productExample],
  createdAt: '2026-12-24T09:00:00.000Z',
  deletedAt: null,
};

const themeExample = {
  id: '550e8400-e29b-41d4-a716-446655440010',
  name: 'Summer Linen Edit',
  themeColorId: '550e8400-e29b-41d4-a716-446655440014',
  themeColor: colorExample,
  createdAt: '2026-12-24T09:00:00.000Z',
  deletedAt: null,
};

@ApiTags('Admin Collections')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, DeviceGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminCollectionsController {
  constructor(private readonly collectionsService: CollectionsService) {}

  // --- Theme Endpoints ---

  @Post('themes')
  @ApiOperation({
    summary: 'Create a collection theme mapped to a color (Admin)',
  })
  @ApiBody({
    type: CreateThemeDto,
    examples: {
      theme: {
        summary: 'Create a theme linked to a color',
        value: {
          name: 'Summer Linen Edit',
          themeColorId: '550e8400-e29b-41d4-a716-446655440014',
        },
      },
    },
  })
  @ApiExampleResponse(themeExample, 201)
  createTheme(@Body() dto: CreateThemeDto) {
    return this.collectionsService.createTheme(dto);
  }

  @Get('themes')
  @ApiOperation({ summary: 'List all collection themes (Admin)' })
  @ApiExampleResponse([themeExample])
  findAllThemes() {
    return this.collectionsService.findAllThemes();
  }

  @Delete('themes/:id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Soft-delete a collection theme (Admin)' })
  @ApiExampleResponse({
    deleted: true,
    id: '550e8400-e29b-41d4-a716-446655440010',
  })
  removeTheme(@Param('id', ParseUUIDPipe) id: string) {
    return this.collectionsService.removeTheme(id);
  }

  // --- Collection Endpoints ---

  @Post('collections')
  @ApiOperation({ summary: 'Create an independent collection (Admin)' })
  @ApiBody({
    type: CreateCollectionDto,
    examples: {
      collection: {
        summary: 'Create a collection with a theme and product',
        value: {
          title: 'Lagos Resort Drop',
          description:
            'Lightweight pieces curated for warm days and coastal trips.',
          coverImage: '550e8400-e29b-41d4-a716-446655440035',
          themeId: '550e8400-e29b-41d4-a716-446655440010',
          productIds: ['550e8400-e29b-41d4-a716-446655440050'],
        },
      },
    },
  })
  @ApiExampleResponse(collectionExample, 201)
  createCollection(@Body() dto: CreateCollectionDto) {
    return this.collectionsService.createCollection(dto);
  }

  @Get('collections')
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiOperation({ summary: 'List collections for admin management' })
  @ApiExampleResponse([collectionExample])
  findAllCollections(@Query('includeDeleted') includeDeleted?: string) {
    return this.collectionsService.findAllCollections(
      includeDeleted === 'true',
    );
  }

  @Get('collections/:id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiOperation({ summary: 'Get a collection by ID (Admin)' })
  @ApiExampleResponse(collectionExample)
  findOneCollection(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    return this.collectionsService.findOneCollection(
      id,
      includeDeleted === 'true',
    );
  }

  @Patch('collections/:id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOperation({
    summary: 'Update collection details, theme, or assigned products (Admin)',
  })
  @ApiBody({
    type: UpdateCollectionDto,
    examples: {
      collection: {
        summary: 'Update collection details',
        value: {
          title: 'Lagos Summer Resort Edit',
          description: 'Updated warm-weather collection.',
        },
      },
    },
  })
  @ApiExampleResponse({
    ...collectionExample,
    title: 'Lagos Summer Resort Edit',
    description: 'Updated warm-weather collection.',
  })
  updateCollection(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCollectionDto,
  ) {
    return this.collectionsService.updateCollection(id, dto);
  }

  @Post('collections/:id/products')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Assign products into a collection (Admin)' })
  @ApiBody({
    type: AssignCollectionProductsDto,
    examples: {
      products: {
        summary: 'Assign products to this collection',
        value: { productIds: ['550e8400-e29b-41d4-a716-446655440050'] },
      },
    },
  })
  @ApiExampleResponse(collectionExample, 201)
  assignProducts(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignCollectionProductsDto,
  ) {
    return this.collectionsService.assignProducts(id, dto);
  }

  @Delete('collections/:id/products/:productId')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiParam({ name: 'productId', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Remove a product from a collection (Admin)' })
  @ApiExampleResponse({
    ...collectionExample,
    productsCount: 0,
    products: [],
  })
  unassignProduct(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    return this.collectionsService.unassignProduct(id, productId);
  }

  @Delete('collections/:id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Soft-delete a collection (Admin)' })
  @ApiExampleResponse({
    deleted: true,
    id: '550e8400-e29b-41d4-a716-446655440080',
  })
  removeCollection(@Param('id', ParseUUIDPipe) id: string) {
    return this.collectionsService.softDeleteCollection(id);
  }
}
