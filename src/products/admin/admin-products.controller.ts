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
  Req,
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
import { Request } from 'express';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Role } from '../../users/enums/role.enum';
import { DeviceGuard } from '../../auth/guards/device.guard';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateProductDto } from '../dto/update-product.dto';
import { AdminActor, AdminProductsService } from './admin-products.service';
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
  colors: [
    {
      id: '550e8400-e29b-41d4-a716-446655440014',
      name: 'Midnight Navy',
      hex: '#333673',
      createdAt: '2026-12-24T09:00:00.000Z',
      deletedAt: null,
    },
  ],
  tags: [
    {
      id: '550e8400-e29b-41d4-a716-446655440016',
      tagName: 'Linen',
      createdAt: '2026-12-24T09:00:00.000Z',
      deletedAt: null,
    },
  ],
  createdBy: 'Amina Admin',
  createdAt: '2026-12-24T09:00:00.000Z',
  deletedAt: null,
};

@ApiTags('Admin Products')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, DeviceGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin/products')
export class AdminProductsController {
  constructor(private readonly adminProductsService: AdminProductsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a product (Admin)' })
  @ApiBody({
    type: CreateProductDto,
    examples: {
      product: {
        summary: 'Create a product with a variant and linked color/tag IDs',
        value: {
          sku: 'SKU-LINEN-001',
          title: 'Relaxed Linen Overshirt',
          description: 'Breathable woven shirt for warm weather.',
          priceInKobo: 1200000,
          numberInStock: 25,
          coverImage: '550e8400-e29b-41d4-a716-446655440030',
          gallery: [
            '550e8400-e29b-41d4-a716-446655440031',
            '550e8400-e29b-41d4-a716-446655440032',
          ],
          variation: {
            color: true,
            colorValues: ['#333673'],
            size: true,
            sizeValues: ['XL', 'SM'],
          },
          colorIds: ['550e8400-e29b-41d4-a716-446655440014'],
          tagIds: ['550e8400-e29b-41d4-a716-446655440016'],
        },
      },
    },
  })
  @ApiExampleResponse(productExample, 201)
  create(
    @Body() dto: CreateProductDto,
    @Req() req: Request & { user?: AdminActor },
  ) {
    return this.adminProductsService.create(dto, req.user);
  }

  @Get()
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiOperation({ summary: 'List products for admin management' })
  @ApiExampleResponse([productExample])
  findAll(@Query('includeDeleted') includeDeleted?: string) {
    return this.adminProductsService.findAll(includeDeleted === 'true');
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiOperation({ summary: 'Get a single product by ID (Admin)' })
  @ApiExampleResponse(productExample)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    return this.adminProductsService.findOne(id, includeDeleted === 'true');
  }

  @Patch(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Update a product (Admin)' })
  @ApiBody({
    type: UpdateProductDto,
    examples: {
      productUpdate: {
        summary: 'Update product stock and price',
        value: { priceInKobo: 1350000, numberInStock: 18 },
      },
    },
  })
  @ApiExampleResponse(productExample)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.adminProductsService.update(id, dto);
  }

  @Delete(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Soft-delete a product (Admin)' })
  @ApiExampleResponse({
    deleted: true,
    id: '550e8400-e29b-41d4-a716-446655440050',
  })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminProductsService.softDelete(id);
  }

  @Patch(':id/restore')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Restore a soft-deleted product (Admin)' })
  @ApiExampleResponse(productExample)
  restore(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminProductsService.restore(id);
  }
}
