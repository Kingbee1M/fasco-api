import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ColorsService } from '../products/colors/colors.service';
import { Product } from '../products/entities/product.entity';
import { formatProductResponse } from '../products/product-response.util';
import { getProductImageReferences } from '../products/product-response.util';
import { AssignCollectionProductsDto } from './dto/assign-collection-products.dto';
import { CreateCollectionDto } from './dto/create-collection.dto';
import { CreateThemeDto } from './dto/create-theme.dto';
import { UpdateCollectionDto } from './dto/update-collection.dto';
import { Collection } from './entities/collection.entity';
import { Theme } from './entities/theme.entity';
import { MediaService } from '../media/media.service';

@Injectable()
export class CollectionsService {
  constructor(
    @InjectRepository(Collection)
    private readonly collectionRepository: Repository<Collection>,
    @InjectRepository(Theme)
    private readonly themeRepository: Repository<Theme>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly colorsService: ColorsService,
    private readonly mediaService: MediaService,
  ) {}

  private async resolveTheme(themeId?: string | null): Promise<Theme | null> {
    if (!themeId) {
      return null;
    }
    const theme = await this.themeRepository.findOne({
      where: { id: themeId },
      relations: { themeColor: true },
    });
    if (!theme) {
      throw new NotFoundException(`Theme ${themeId} not found`);
    }
    return theme;
  }

  private async resolveProducts(productIds?: string[]): Promise<Product[]> {
    if (!productIds?.length) {
      return [];
    }
    const products = await this.productRepository.find({
      where: { id: In(productIds) },
      relations: { colors: true, tags: true },
    });
    if (products.length !== productIds.length) {
      throw new NotFoundException('One or more product IDs were not found');
    }
    return products;
  }

  private async formatCollection(collection: Collection) {
    const products = collection.products ?? [];
    const imageReferences = [
      ...(collection.coverImage ? [collection.coverImage] : []),
      ...products.flatMap(getProductImageReferences),
    ];
    const mediaByReference =
      await this.mediaService.resolveMediaMap(imageReferences);
    const formattedProducts = await Promise.all(
      products.map((product) => this.formatProduct(product, mediaByReference)),
    );

    return {
      id: collection.id,
      title: collection.title,
      description: collection.description,
      coverImage: collection.coverImage
        ? (mediaByReference.get(collection.coverImage) ?? null)
        : null,
      themeId: collection.themeId,
      theme: collection.theme
        ? {
            id: collection.theme.id,
            name: collection.theme.name,
            themeColorId: collection.theme.themeColorId,
            themeColor: collection.theme.themeColor
              ? {
                  id: collection.theme.themeColor.id,
                  name: collection.theme.themeColor.name,
                  hex: collection.theme.themeColor.hex,
                }
              : null,
          }
        : null,
      productsCount: formattedProducts.length,
      products: formattedProducts,
      createdAt: collection.createdAt,
      deletedAt: collection.deletedAt,
    };
  }

  private async formatProduct(
    product: Product,
    mediaByReference: Awaited<ReturnType<MediaService['resolveMediaMap']>>,
  ) {
    const hexes = product.variation?.colorValues ?? [];
    const lookupColors = await this.colorsService.findByHexes(hexes);

    return formatProductResponse(product, lookupColors, mediaByReference);
  }

  // --- Themes (Admin) ---

  async createTheme(dto: CreateThemeDto): Promise<Theme> {
    let themeColorId: string | null = null;
    if (dto.themeColorId) {
      const color = await this.colorsService.findByIds([dto.themeColorId]);
      themeColorId = color[0].id;
    }

    const theme = this.themeRepository.create({
      name: dto.name.trim(),
      themeColorId,
    });

    const saved = await this.themeRepository.save(theme);
    return this.themeRepository.findOneOrFail({
      where: { id: saved.id },
      relations: { themeColor: true },
    });
  }

  async findAllThemes(): Promise<Theme[]> {
    return this.themeRepository.find({
      relations: { themeColor: true },
      order: { createdAt: 'DESC' },
    });
  }

  async removeTheme(id: string): Promise<{ deleted: true; id: string }> {
    const existing = await this.themeRepository.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Theme ${id} not found`);
    }
    await this.themeRepository.softDelete(id);
    return { deleted: true, id };
  }

  // --- Collections (Admin & Storefront) ---

  async createCollection(dto: CreateCollectionDto) {
    const theme = await this.resolveTheme(dto.themeId);
    const products = await this.resolveProducts(dto.productIds);
    await this.mediaService.assertMediaIdsExist(
      dto.coverImage ? [dto.coverImage] : [],
    );

    const collection = this.collectionRepository.create({
      title: dto.title.trim(),
      description: dto.description ?? null,
      coverImage: dto.coverImage ?? null,
      themeId: theme?.id ?? null,
      products,
    });

    const saved = await this.collectionRepository.save(collection);
    const full = await this.collectionRepository.findOneOrFail({
      where: { id: saved.id },
      relations: {
        theme: { themeColor: true },
        products: { colors: true, tags: true },
      },
    });

    return this.formatCollection(full);
  }

  async findAllCollections(includeDeleted = false) {
    const collections = await this.collectionRepository.find({
      relations: {
        theme: { themeColor: true },
        products: { colors: true, tags: true },
      },
      withDeleted: includeDeleted,
      order: { createdAt: 'DESC' },
    });

    return Promise.all(collections.map((c) => this.formatCollection(c)));
  }

  async findOneCollection(id: string, includeDeleted = false) {
    const collection = await this.collectionRepository.findOne({
      where: { id },
      relations: {
        theme: { themeColor: true },
        products: { colors: true, tags: true },
      },
      withDeleted: includeDeleted,
    });

    if (!collection) {
      throw new NotFoundException(`Collection ${id} not found`);
    }

    return this.formatCollection(collection);
  }

  async updateCollection(id: string, dto: UpdateCollectionDto) {
    const collection = await this.collectionRepository.findOne({
      where: { id },
      relations: {
        theme: { themeColor: true },
        products: { colors: true, tags: true },
      },
    });

    if (!collection) {
      throw new NotFoundException(`Collection ${id} not found`);
    }

    if (dto.title !== undefined) {
      collection.title = dto.title.trim();
    }
    if (dto.description !== undefined) {
      collection.description = dto.description;
    }
    if (dto.coverImage !== undefined) {
      await this.mediaService.assertMediaIdsExist(
        dto.coverImage ? [dto.coverImage] : [],
      );
      collection.coverImage = dto.coverImage;
    }
    if (dto.themeId !== undefined) {
      const theme = await this.resolveTheme(dto.themeId);
      collection.themeId = theme?.id ?? null;
    }
    if (dto.productIds !== undefined) {
      collection.products = await this.resolveProducts(dto.productIds);
    }

    await this.collectionRepository.save(collection);

    const updated = await this.collectionRepository.findOneOrFail({
      where: { id },
      relations: {
        theme: { themeColor: true },
        products: { colors: true, tags: true },
      },
    });

    return this.formatCollection(updated);
  }

  async assignProducts(id: string, dto: AssignCollectionProductsDto) {
    const collection = await this.collectionRepository.findOne({
      where: { id },
      relations: {
        theme: { themeColor: true },
        products: { colors: true, tags: true },
      },
    });

    if (!collection) {
      throw new NotFoundException(`Collection ${id} not found`);
    }

    const incoming = await this.resolveProducts(dto.productIds);
    const mergedById = new Map<string, Product>();
    for (const p of collection.products ?? []) {
      mergedById.set(p.id, p);
    }
    for (const p of incoming) {
      mergedById.set(p.id, p);
    }

    collection.products = Array.from(mergedById.values());
    await this.collectionRepository.save(collection);

    const updated = await this.collectionRepository.findOneOrFail({
      where: { id },
      relations: {
        theme: { themeColor: true },
        products: { colors: true, tags: true },
      },
    });

    return this.formatCollection(updated);
  }

  async unassignProduct(collectionId: string, productId: string) {
    const collection = await this.collectionRepository.findOne({
      where: { id: collectionId },
      relations: {
        theme: { themeColor: true },
        products: { colors: true, tags: true },
      },
    });

    if (!collection) {
      throw new NotFoundException(`Collection ${collectionId} not found`);
    }

    collection.products = (collection.products ?? []).filter(
      (p) => p.id !== productId,
    );
    await this.collectionRepository.save(collection);

    const updated = await this.collectionRepository.findOneOrFail({
      where: { id: collectionId },
      relations: {
        theme: { themeColor: true },
        products: { colors: true, tags: true },
      },
    });

    return this.formatCollection(updated);
  }

  async softDeleteCollection(
    id: string,
  ): Promise<{ deleted: true; id: string }> {
    const existing = await this.collectionRepository.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Collection ${id} not found`);
    }
    await this.collectionRepository.softDelete(id);
    return { deleted: true, id };
  }
}
