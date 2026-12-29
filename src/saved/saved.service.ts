import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ColorsService } from '../products/colors/colors.service';
import { Product } from '../products/entities/product.entity';
import {
  formatProductResponse,
  getProductImageReferences,
} from '../products/product-response.util';
import { SavedProduct } from './entities/saved-product.entity';
import { MediaService } from '../media/media.service';

@Injectable()
export class SavedService {
  constructor(
    @InjectRepository(SavedProduct)
    private readonly savedRepository: Repository<SavedProduct>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly colorsService: ColorsService,
    private readonly mediaService: MediaService,
  ) {}

  private async ensureProductExists(productId: string): Promise<void> {
    const exists = await this.productRepository.exists({
      where: { id: productId },
    });
    if (!exists) {
      throw new NotFoundException(`Product ${productId} not found`);
    }
  }

  async toggle(
    productId: string,
    userId: string,
  ): Promise<{ productId: string; saved: boolean }> {
    await this.ensureProductExists(productId);

    const existing = await this.savedRepository.findOne({
      where: { productId, userId },
    });

    if (existing) {
      await this.savedRepository.remove(existing);
      return { productId, saved: false };
    }

    const created = this.savedRepository.create({ productId, userId });
    await this.savedRepository.save(created);
    return { productId, saved: true };
  }

  async isSaved(
    productId: string,
    userId: string,
  ): Promise<{ productId: string; saved: boolean }> {
    await this.ensureProductExists(productId);
    const saved = await this.savedRepository.exists({
      where: { productId, userId },
    });
    return { productId, saved };
  }

  async findUserSavedProducts(userId: string) {
    const items = await this.savedRepository.find({
      where: { userId },
      relations: {
        product: {
          colors: true,
          tags: true,
        },
      },
      order: { createdAt: 'DESC' },
    });

    const savedItems = items.filter((item) => Boolean(item.product));
    const mediaByReference = await this.mediaService.resolveMediaMap(
      savedItems.flatMap((item) => getProductImageReferences(item.product)),
    );

    return Promise.all(
      savedItems.map(async (item) => {
        const hexes = item.product.variation?.colorValues ?? [];
        const lookupColors = await this.colorsService.findByHexes(hexes);

        return {
          savedId: item.id,
          savedAt: item.createdAt,
          product: formatProductResponse(
            item.product,
            lookupColors,
            mediaByReference,
          ),
        };
      }),
    );
  }
}
