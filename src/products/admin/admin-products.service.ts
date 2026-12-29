import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ColorsService } from '../colors/colors.service';
import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateProductDto } from '../dto/update-product.dto';
import { Product } from '../entities/product.entity';
import {
  formatProductResponse,
  FormattedProduct,
  getProductImageReferences,
} from '../product-response.util';
import { Tag } from '../../tags/entities/tag.entity';
import { MediaService } from '../../media/media.service';

export interface AdminActor {
  userId?: string;
  sub?: string;
  name?: string;
  fullName?: string;
  email?: string;
}

@Injectable()
export class AdminProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
    private readonly colorsService: ColorsService,
    private readonly mediaService: MediaService,
  ) {}

  private resolveAdminName(actor?: AdminActor): string {
    return (
      actor?.name?.trim() ||
      actor?.fullName?.trim() ||
      actor?.email?.trim() ||
      'Admin'
    );
  }

  private async resolveTags(tagIds?: string[]): Promise<Tag[]> {
    if (!tagIds?.length) {
      return [];
    }
    const tags = await this.tagRepository.find({ where: { id: In(tagIds) } });
    if (tags.length !== tagIds.length) {
      throw new NotFoundException('One or more tag IDs were not found');
    }
    return tags;
  }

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

  async create(
    dto: CreateProductDto,
    actor?: AdminActor,
  ): Promise<FormattedProduct> {
    const existingSku = await this.productRepository.findOne({
      where: { sku: dto.sku.trim() },
      withDeleted: true,
    });
    if (existingSku) {
      throw new ConflictException(
        `Product with SKU "${dto.sku}" already exists`,
      );
    }

    await this.mediaService.assertMediaIdsExist([
      ...(dto.coverImage ? [dto.coverImage] : []),
      ...(dto.gallery ?? []),
    ]);

    const colors = await this.colorsService.findByIds(dto.colorIds ?? []);
    const tags = await this.resolveTags(dto.tagIds);

    const normalizedVariation = dto.variation
      ? {
          ...dto.variation,
          colorValues: dto.variation.colorValues?.map((h) =>
            h.trim().toUpperCase(),
          ),
        }
      : null;

    const product = this.productRepository.create({
      sku: dto.sku.trim(),
      title: dto.title.trim(),
      description: dto.description ?? null,
      priceInKobo: dto.priceInKobo,
      numberInStock: dto.numberInStock,
      coverImage: dto.coverImage ?? null,
      gallery: dto.gallery ?? null,
      variation: normalizedVariation,
      colors,
      tags,
      createdBy: this.resolveAdminName(actor),
    });

    const saved = await this.productRepository.save(product);
    const full = await this.productRepository.findOneOrFail({
      where: { id: saved.id },
      relations: { colors: true, tags: true },
    });
    return this.buildFormattedProduct(full);
  }

  async findAll(includeDeleted = false): Promise<FormattedProduct[]> {
    const products = await this.productRepository.find({
      relations: { colors: true, tags: true },
      withDeleted: includeDeleted,
      order: { createdAt: 'DESC' },
    });

    const mediaByReference = await this.mediaService.resolveMediaMap(
      products.flatMap(getProductImageReferences),
    );
    return Promise.all(
      products.map((product) =>
        this.buildFormattedProduct(product, mediaByReference),
      ),
    );
  }

  async findOne(id: string, includeDeleted = false): Promise<FormattedProduct> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: { colors: true, tags: true },
      withDeleted: includeDeleted,
    });

    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }

    return this.buildFormattedProduct(product);
  }

  async update(id: string, dto: UpdateProductDto): Promise<FormattedProduct> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: { colors: true, tags: true },
    });

    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }

    await this.mediaService.assertMediaIdsExist([
      ...(dto.coverImage ? [dto.coverImage] : []),
      ...(dto.gallery ?? []),
    ]);

    if (dto.sku !== undefined && dto.sku.trim() !== product.sku) {
      const skuTaken = await this.productRepository.findOne({
        where: { sku: dto.sku.trim() },
        withDeleted: true,
      });
      if (skuTaken) {
        throw new ConflictException(
          `Product with SKU "${dto.sku}" already exists`,
        );
      }
      product.sku = dto.sku.trim();
    }

    if (dto.title !== undefined) {
      product.title = dto.title.trim();
    }
    if (dto.description !== undefined) {
      product.description = dto.description;
    }
    if (dto.priceInKobo !== undefined) {
      product.priceInKobo = dto.priceInKobo;
    }
    if (dto.numberInStock !== undefined) {
      product.numberInStock = dto.numberInStock;
    }
    if (dto.coverImage !== undefined) {
      product.coverImage = dto.coverImage;
    }
    if (dto.gallery !== undefined) {
      product.gallery = dto.gallery;
    }
    if (dto.variation !== undefined) {
      product.variation = dto.variation
        ? {
            ...dto.variation,
            colorValues: dto.variation.colorValues?.map((h) =>
              h.trim().toUpperCase(),
            ),
          }
        : null;
    }
    if (dto.colorIds !== undefined) {
      product.colors = await this.colorsService.findByIds(dto.colorIds);
    }
    if (dto.tagIds !== undefined) {
      product.tags = await this.resolveTags(dto.tagIds);
    }

    await this.productRepository.save(product);

    const updated = await this.productRepository.findOneOrFail({
      where: { id },
      relations: { colors: true, tags: true },
    });

    return this.buildFormattedProduct(updated);
  }

  async softDelete(id: string): Promise<{ deleted: true; id: string }> {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    await this.productRepository.softDelete(id);
    return { deleted: true, id };
  }

  async restore(id: string): Promise<FormattedProduct> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: { colors: true, tags: true },
      withDeleted: true,
    });
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    await this.productRepository.restore(id);
    return this.findOne(id, false);
  }
}
