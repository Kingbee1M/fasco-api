import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { DeviceGuard } from '../auth/guards/device.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpsertRatingDto } from './dto/upsert-rating.dto';
import { RatingsService } from './ratings.service';
import { ApiExampleResponse } from '../swagger/api-example-response.decorator';

interface AuthenticatedUser {
  userId?: string;
  id?: string;
  sub?: string;
}

@ApiTags('Product Ratings')
@Controller('products/:productId/ratings')
export class RatingsController {
  constructor(private readonly ratingsService: RatingsService) {}

  private extractUserId(req: Request & { user?: AuthenticatedUser }): string {
    const userId = req.user?.userId ?? req.user?.id ?? req.user?.sub;
    if (!userId) {
      throw new UnauthorizedException(
        'Authenticated user ID missing from request',
      );
    }
    return userId;
  }

  @Get()
  @ApiParam({ name: 'productId', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Get product rating summary and list of ratings' })
  @ApiExampleResponse({
    productId: '550e8400-e29b-41d4-a716-446655440050',
    average: 4.5,
    count: 2,
    breakdown: { '1': 0, '2': 0, '3': 0, '4': 1, '5': 1 },
    ratings: [
      {
        id: '550e8400-e29b-41d4-a716-446655440060',
        rating: 5,
        userId: '550e8400-e29b-41d4-a716-446655440000',
        userProfileId: 'PRF12345678',
        createdAt: '2026-12-24T09:00:00.000Z',
        updatedAt: '2026-12-24T09:00:00.000Z',
      },
    ],
  })
  findByProduct(@Param('productId', ParseUUIDPipe) productId: string) {
    return this.ratingsService.findByProduct(productId);
  }

  @Put()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, DeviceGuard)
  @ApiParam({ name: 'productId', type: String, format: 'uuid' })
  @ApiOperation({
    summary: 'Create or update current user rating (1-5) for a product',
  })
  @ApiBody({
    type: UpsertRatingDto,
    examples: {
      rating: {
        summary: 'Submit a five-star rating',
        value: { rating: 5 },
      },
    },
  })
  @ApiExampleResponse(
    {
      id: '550e8400-e29b-41d4-a716-446655440060',
      productId: '550e8400-e29b-41d4-a716-446655440050',
      userId: '550e8400-e29b-41d4-a716-446655440000',
      rating: 5,
      createdAt: '2026-12-24T09:00:00.000Z',
      updatedAt: '2026-12-24T09:00:00.000Z',
    },
    200,
  )
  upsert(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpsertRatingDto,
    @Req() req: Request & { user?: AuthenticatedUser },
  ) {
    return this.ratingsService.upsert(productId, this.extractUserId(req), dto);
  }

  @Delete()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, DeviceGuard)
  @ApiParam({ name: 'productId', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Remove current user rating for a product' })
  @ApiExampleResponse({
    deleted: true,
    productId: '550e8400-e29b-41d4-a716-446655440050',
  })
  remove(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Req() req: Request & { user?: AuthenticatedUser },
  ) {
    return this.ratingsService.remove(productId, this.extractUserId(req));
  }
}
