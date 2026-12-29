import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UnauthorizedException,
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
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../users/enums/role.enum';
import { DeviceGuard } from '../auth/guards/device.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { ApiExampleResponse } from '../swagger/api-example-response.decorator';

interface AuthenticatedUser {
  userId?: string;
  id?: string;
  sub?: string;
}

@ApiTags('Product Comments')
@Controller()
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  private extractUserId(req: Request & { user?: AuthenticatedUser }): string {
    const userId = req.user?.userId ?? req.user?.id ?? req.user?.sub;
    if (!userId) {
      throw new UnauthorizedException(
        'Authenticated user ID missing from request',
      );
    }
    return userId;
  }

  @Get('products/:productId/comments')
  @ApiParam({ name: 'productId', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Get threaded comments for a product' })
  @ApiExampleResponse([
    {
      id: '550e8400-e29b-41d4-a716-446655440040',
      productId: '550e8400-e29b-41d4-a716-446655440050',
      comment: 'Does this linen shirt shrink after washing?',
      isParent: true,
      parentId: null,
      authorProfileId: 'PRF12345678',
      repliedToProfileId: null,
      createdAt: '2026-12-24T09:00:00.000Z',
      deletedAt: null,
      replies: [],
    },
  ])
  findByProduct(@Param('productId', ParseUUIDPipe) productId: string) {
    return this.commentsService.findThreadedByProduct(productId);
  }

  @Post('products/:productId/comments')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, DeviceGuard)
  @ApiParam({ name: 'productId', type: String, format: 'uuid' })
  @ApiOperation({
    summary: 'Post a comment or reply to a comment on a product',
  })
  @ApiBody({
    type: CreateCommentDto,
    examples: {
      comment: {
        summary: 'Post a top-level comment',
        value: { comment: 'Does this linen shirt shrink after washing?' },
      },
      reply: {
        summary: 'Reply to an existing comment',
        value: {
          comment: 'It keeps its shape when washed in cold water.',
          replyToCommentId: '550e8400-e29b-41d4-a716-446655440040',
        },
      },
    },
  })
  @ApiExampleResponse(
    {
      id: '550e8400-e29b-41d4-a716-446655440041',
      productId: '550e8400-e29b-41d4-a716-446655440050',
      comment: 'Does this linen shirt shrink after washing?',
      isParent: true,
      parentId: null,
      authorProfileId: 'PRF12345678',
      repliedToProfileId: null,
      createdAt: '2026-12-24T09:00:00.000Z',
      deletedAt: null,
    },
    201,
  )
  create(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: CreateCommentDto,
    @Req() req: Request & { user?: AuthenticatedUser },
  ) {
    return this.commentsService.create(productId, this.extractUserId(req), dto);
  }

  @Delete('products/:productId/comments/:commentId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, DeviceGuard)
  @ApiParam({ name: 'productId', type: String, format: 'uuid' })
  @ApiParam({ name: 'commentId', type: String, format: 'uuid' })
  @ApiOperation({ summary: 'Soft-delete your own comment on a product' })
  @ApiExampleResponse({
    deleted: true,
    id: '550e8400-e29b-41d4-a716-446655440040',
  })
  removeOwn(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Param('commentId', ParseUUIDPipe) commentId: string,
    @Req() req: Request & { user?: AuthenticatedUser },
  ) {
    return this.commentsService.removeOwn(
      productId,
      commentId,
      this.extractUserId(req),
    );
  }

  @Get('admin/products/:productId/comments')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, DeviceGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiParam({ name: 'productId', type: String, format: 'uuid' })
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiOperation({ summary: 'Get all comments for a product (Admin)' })
  @ApiExampleResponse({
    productId: '550e8400-e29b-41d4-a716-446655440050',
    total: 1,
    comments: [
      {
        id: '550e8400-e29b-41d4-a716-446655440040',
        productId: '550e8400-e29b-41d4-a716-446655440050',
        comment: 'Does this linen shirt shrink after washing?',
        isParent: true,
        parentId: null,
        authorProfileId: 'PRF12345678',
        repliedToProfileId: null,
        createdAt: '2026-12-24T09:00:00.000Z',
        deletedAt: null,
      },
    ],
  })
  findAllForAdmin(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    return this.commentsService.findAllForAdmin(
      productId,
      includeDeleted === 'true',
    );
  }
}
