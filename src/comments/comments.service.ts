import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Product } from '../products/entities/product.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import { ProductComment } from './entities/product-comment.entity';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(ProductComment)
    private readonly commentRepository: Repository<ProductComment>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  private async ensureProductExists(productId: string): Promise<void> {
    const exists = await this.productRepository.exists({ where: { id: productId } });
    if (!exists) {
      throw new NotFoundException(`Product ${productId} not found`);
    }
  }

  private formatCommentItem(item: ProductComment) {
    return {
      id: item.id,
      productId: item.productId,
      comment: item.comment,
      isParent: item.isParent,
      parentId: item.parentId,
      authorProfileId: item.user?.profileId ?? null,
      repliedToProfileId: item.repliedToUser?.profileId ?? null,
      createdAt: item.createdAt,
      deletedAt: item.deletedAt,
    };
  }

  async create(productId: string, userId: string, dto: CreateCommentDto) {
    await this.ensureProductExists(productId);

    let isParent = true;
    let parentId: string | null = null;
    let repliedToUserId: string | null = null;

    if (dto.replyToCommentId) {
      const target = await this.commentRepository.findOne({
        where: { id: dto.replyToCommentId, productId },
      });

      if (!target) {
        throw new NotFoundException(
          `Target comment ${dto.replyToCommentId} not found on product ${productId}`,
        );
      }

      isParent = false;
      // Keep replies flat at one sub-level under the root parent comment.
      parentId = target.isParent ? target.id : target.parentId;
      repliedToUserId = target.userId;
    }

    const created = this.commentRepository.create({
      productId,
      userId,
      comment: dto.comment.trim(),
      isParent,
      parentId,
      repliedToUserId,
    });

    const saved = await this.commentRepository.save(created);
    const full = await this.commentRepository.findOneOrFail({
      where: { id: saved.id },
      relations: { user: true, repliedToUser: true },
    });

    return this.formatCommentItem(full);
  }

  async findThreadedByProduct(productId: string) {
    await this.ensureProductExists(productId);

    const rows = await this.commentRepository.find({
      where: { productId },
      relations: { user: true, repliedToUser: true },
      order: { createdAt: 'ASC' },
    });

    const repliesByParentId = new Map<
      string,
      ReturnType<CommentsService['formatCommentItem']>[]
    >();
    const parents: ProductComment[] = [];

    for (const row of rows) {
      if (row.isParent || !row.parentId) {
        parents.push(row);
      } else {
        const list = repliesByParentId.get(row.parentId) ?? [];
        list.push(this.formatCommentItem(row));
        repliesByParentId.set(row.parentId, list);
      }
    }

    return parents.map((parent) => ({
      ...this.formatCommentItem(parent),
      replies: repliesByParentId.get(parent.id) ?? [],
    }));
  }

  async findAllForAdmin(productId: string, includeDeleted = false) {
    await this.ensureProductExists(productId);

    const rows = await this.commentRepository.find({
      where: { productId },
      relations: { user: true, repliedToUser: true },
      withDeleted: includeDeleted,
      order: { createdAt: 'DESC' },
    });

    return {
      productId,
      total: rows.length,
      comments: rows.map((row) => this.formatCommentItem(row)),
    };
  }

  async removeOwn(
    productId: string,
    commentId: string,
    userId: string,
  ): Promise<{ deleted: true; id: string }> {
    const existing = await this.commentRepository.findOne({
      where: { id: commentId, productId, userId, deletedAt: IsNull() },
    });

    if (!existing) {
      throw new NotFoundException('Comment not found for this product and user');
    }

    await this.commentRepository.softDelete(existing.id);
    return { deleted: true, id: existing.id };
  }
}