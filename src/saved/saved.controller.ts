import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { DeviceGuard } from '../auth/guards/device.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SavedService } from './saved.service';
import { ApiExampleResponse } from '../swagger/api-example-response.decorator';

interface AuthenticatedUser {
  userId?: string;
  id?: string;
  sub?: string;
}

@ApiTags('Saved Products')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, DeviceGuard)
@Controller('products')
export class SavedController {
  constructor(private readonly savedService: SavedService) {}

  private extractUserId(req: Request & { user?: AuthenticatedUser }): string {
    const userId = req.user?.userId ?? req.user?.id ?? req.user?.sub;
    if (!userId) {
      throw new UnauthorizedException(
        'Authenticated user ID missing from request',
      );
    }
    return userId;
  }

  @Get('saved/me')
  @ApiOperation({ summary: 'Get all products saved by the current user' })
  @ApiExampleResponse([
    {
      savedId: '550e8400-e29b-41d4-a716-446655440070',
      savedAt: '2026-12-24T09:00:00.000Z',
      product: {
        id: '550e8400-e29b-41d4-a716-446655440050',
        sku: 'SKU-LINEN-001',
        title: 'Relaxed Linen Overshirt',
        description: 'Breathable woven shirt for warm weather.',
        priceInKobo: 1200000,
        numberInStock: 25,
        coverImage: {
          id: '550e8400-e29b-41d4-a716-446655440030',
          name: 'linen-cover.jpg',
          mimeType: 'image/jpeg',
          size: 24576,
          url: 'https://cdn.example.com/products/cover.jpg',
          createdAt: '2026-12-24T09:00:00.000Z',
        },
        gallery: [
          {
            id: '550e8400-e29b-41d4-a716-446655440031',
            name: 'linen-gallery.jpg',
            mimeType: 'image/jpeg',
            size: 32768,
            url: 'https://cdn.example.com/products/gallery-1.jpg',
            createdAt: '2026-12-24T09:00:00.000Z',
          },
        ],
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
    },
  ])
  findMySaved(@Req() req: Request & { user?: AuthenticatedUser }) {
    return this.savedService.findUserSavedProducts(this.extractUserId(req));
  }

  @Get(':productId/saved')
  @ApiParam({ name: 'productId', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Check if a product is saved by the current user' })
  @ApiExampleResponse({
    productId: '550e8400-e29b-41d4-a716-446655440050',
    saved: true,
  })
  isSaved(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Req() req: Request & { user?: AuthenticatedUser },
  ) {
    return this.savedService.isSaved(productId, this.extractUserId(req));
  }

  @Post(':productId/saved/toggle')
  @ApiParam({ name: 'productId', type: String, format: 'uuid' })
  @ApiOperation({
    summary: 'Save or unsave a product in current user inventory',
  })
  @ApiExampleResponse(
    {
      productId: '550e8400-e29b-41d4-a716-446655440050',
      saved: true,
    },
    201,
  )
  toggle(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Req() req: Request & { user?: AuthenticatedUser },
  ) {
    return this.savedService.toggle(productId, this.extractUserId(req));
  }
}
