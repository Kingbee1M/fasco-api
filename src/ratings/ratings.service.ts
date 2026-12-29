import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../products/entities/product.entity';
import { UpsertRatingDto } from './dto/upsert-rating.dto';
import { ProductRating } from './entities/product-rating.entity';

@Injectable()
export class RatingsService {
  constructor(
    @InjectRepository(ProductRating)
    private readonly ratingRepository: Repository<ProductRating>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  private async ensureProductExists(productId: string): Promise<void> {
    const exists = await this.productRepository.exists({ where: { id: productId } });
    if (!exists) {
      throw new NotFoundException(`Product ${productId} not found`);
    }
  }

  async upsert(
    productId: string,
    userId: string,
    dto: UpsertRatingDto,
  ): Promise<ProductRating> {
    await this.ensureProductExists(productId);

    let existing = await this.ratingRepository.findOne({
      where: { productId, userId },
    });

    if (existing) {
      existing.rating = dto.rating;
      return this.ratingRepository.save(existing);
    }

    const created = this.ratingRepository.create({
      productId,
      userId,
      rating: dto.rating,
    });

    return this.ratingRepository.save(created);
  }

  async findByProduct(productId: string) {
    await this.ensureProductExists(productId);

    const ratings = await this.ratingRepository.find({
      where: { productId },
      relations: { user: true },
      order: { updatedAt: 'DESC' },
    });

    const count = ratings.length;
    const average =
      count === 0
        ? 0
        : Number(
            (ratings.reduce((sum, item) => sum + item.rating, 0) / count).toFixed(1),
          );

    const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    for (const item of ratings) {
      if (item.rating >= 1 && item.rating <= 5) {
        breakdown[item.rating as 1 | 2 | 3 | 4 | 5] += 1;
      }
    }

    return {
      productId,
      average,
      count,
      breakdown,
      ratings: ratings.map((r) => ({
        id: r.id,
        rating: r.rating,
        userId: r.userId,
        userProfileId: r.user?.profileId ?? null,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      })),
    };
  }

  async remove(
    productId: string,
    userId: string,
  ): Promise<{ deleted: true; productId: string }> {
    await this.ensureProductExists(productId);

    const existing = await this.ratingRepository.findOne({
      where: { productId, userId },
    });

    if (!existing) {
      throw new NotFoundException('Rating for this product by current user not found');
    }

    await this.ratingRepository.remove(existing);
    return { deleted: true, productId };
  }
}