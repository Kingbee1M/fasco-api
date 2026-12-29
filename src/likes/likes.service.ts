import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../products/entities/product.entity';
import { ProductLike } from './entities/product-like.entity';

@Injectable()
export class LikesService {
  constructor(
    @InjectRepository(ProductLike)
    private readonly likeRepository: Repository<ProductLike>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  private async ensureProductExists(productId: string): Promise<void> {
    const exists = await this.productRepository.exists({ where: { id: productId } });
    if (!exists) {
      throw new NotFoundException(`Product ${productId} not found`);
    }
  }

  async toggle(
    productId: string,
    userId: string,
  ): Promise<{ productId: string; liked: boolean; likesCount: number }> {
    await this.ensureProductExists(productId);

    const existing = await this.likeRepository.findOne({
      where: { productId, userId },
    });

    let liked: boolean;
    if (existing) {
      await this.likeRepository.remove(existing);
      liked = false;
    } else {
      const created = this.likeRepository.create({ productId, userId });
      await this.likeRepository.save(created);
      liked = true;
    }

    const likesCount = await this.likeRepository.count({ where: { productId } });

    return { productId, liked, likesCount };
  }

  async getSummary(productId: string, userId?: string) {
    await this.ensureProductExists(productId);

    const likesCount = await this.likeRepository.count({ where: { productId } });
    const likedByMe = userId
      ? await this.likeRepository.exists({ where: { productId, userId } })
      : false;

    return { productId, likesCount, likedByMe };
  }

  async findUsersWhoLiked(productId: string) {
    await this.ensureProductExists(productId);

    const likes = await this.likeRepository.find({
      where: { productId },
      relations: { user: true },
      order: { createdAt: 'DESC' },
    });

    return {
      productId,
      totalLikes: likes.length,
      users: likes.map((like) => ({
        likeId: like.id,
        profileId: like.user?.profileId ?? null,
        likedAt: like.createdAt,
      })),
    };
  }
}