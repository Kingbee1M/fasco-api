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
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../users/enums/role.enum';
import { DeviceGuard } from '../auth/guards/device.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { LikesService } from './likes.service';
import { ApiExampleResponse } from '../swagger/api-example-response.decorator';

interface AuthenticatedUser {
  userId?: string;
  id?: string;
  sub?: string;
}

@ApiTags('Product Likes')
@Controller()
export class LikesController {
  constructor(private readonly likesService: LikesService) {}

  private extractUserId(req: Request & { user?: AuthenticatedUser }): string {
    const userId = req.user?.userId ?? req.user?.id ?? req.user?.sub;
    if (!userId) {
      throw new UnauthorizedException(
        'Authenticated user ID missing from request',
      );
    }
    return userId;
  }

  @Get('products/:productId/likes')
  @ApiParam({ name: 'productId', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Get product like count' })
  @ApiExampleResponse({
    productId: '550e8400-e29b-41d4-a716-446655440050',
    likesCount: 24,
    likedByMe: false,
  })
  getSummary(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Req() req: Request & { user?: AuthenticatedUser },
  ) {
    const userId = req.user?.userId ?? req.user?.id ?? req.user?.sub;
    return this.likesService.getSummary(productId, userId);
  }

  @Post('products/:productId/likes/toggle')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, DeviceGuard)
  @ApiParam({ name: 'productId', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Toggle like on a product for current user' })
  @ApiExampleResponse(
    {
      productId: '550e8400-e29b-41d4-a716-446655440050',
      liked: true,
      likesCount: 25,
    },
    201,
  )
  toggle(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Req() req: Request & { user?: AuthenticatedUser },
  ) {
    return this.likesService.toggle(productId, this.extractUserId(req));
  }

  @Get('admin/products/:productId/likes')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, DeviceGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiParam({ name: 'productId', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Get all users who liked a product (Admin)' })
  @ApiExampleResponse({
    productId: '550e8400-e29b-41d4-a716-446655440050',
    totalLikes: 1,
    users: [
      {
        likeId: '550e8400-e29b-41d4-a716-446655440051',
        profileId: 'PRF12345678',
        likedAt: '2026-12-24T09:00:00.000Z',
      },
    ],
  })
  findUsersWhoLiked(@Param('productId', ParseUUIDPipe) productId: string) {
    return this.likesService.findUsersWhoLiked(productId);
  }
}
