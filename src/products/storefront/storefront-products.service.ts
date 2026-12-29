import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ColorsService } from '../colors/colors.service';
import { Product } from '../entities/product.entity';
import {
  formatProductResponse,
  FormattedProduct,
  getProductImageReferences,
} from '../product-response.util';
import { MediaService } from '../../media/media.service';

export interface StorefrontProductQuery {
  search?: string;
  tag?: string;
  color?: string;
  inStock?: boolean;
}

@Injectable()
export class StorefrontProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly colorsService: ColorsService,
    private readonly mediaService: MediaService,
  ) {}

  private async buildFormattedProduct(
    product: Product,
    resolvedMedia?: Awaited<ReturnType<MediaService['resolveMediaMap']>>,
  ): Promise<FormattedProduct> {
    const hexes = product.variation?.colorValues ?? [];
    const [lookupColors, mediaByReference] = await Promise.all([
      this.colorsService.findByHexes(hexes),
      resolvedMedia ??
        this.mediaService.resolveMediaMap(getProductImageReferences(product)),
    ]);

    return formatProductResponse(product, lookupColors, mediaByReference);
  }

  async findAll(
    query: StorefrontProductQuery = {},
  ): Promise<FormattedProduct[]> {
    const qb = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.colors', 'color')
      .leftJoinAndSelect('product.tags', 'tag')
      .where('product.deleted_at IS NULL')
      .orderBy('product.created_at', 'DESC');

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        '(product.title ILIKE :term OR product.description ILIKE :term OR product.sku ILIKE :term)',
        { term },
      );
    }

    if (query.tag?.trim()) {
      qb.andWhere('LOWER(tag.tag_name) = LOWER(:tag)', {
        tag: query.tag.trim(),
      });
    }

    if (query.color?.trim()) {
      const colorFilter = query.color.trim();
      qb.andWhere(
        '(LOWER(color.name) = LOWER(:colorName) OR UPPER(color.hex) = UPPER(:colorHex))',
        { colorName: colorFilter, colorHex: colorFilter },
      );
    }

    if (query.inStock) {
      qb.andWhere('product.number_in_stock > 0');
    }

    const products = await qb.getMany();
    const mediaByReference = await this.mediaService.resolveMediaMap(
      products.flatMap(getProductImageReferences),
    );

    return Promise.all(
      products.map((product) =>
        this.buildFormattedProduct(product, mediaByReference),
      ),
    );
  }

  async findOne(id: string): Promise<FormattedProduct> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: { colors: true, tags: true },
    });

    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }

    return this.buildFormattedProduct(product);
  }
}
