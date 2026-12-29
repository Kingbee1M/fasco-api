import { Color } from './colors/entities/color.entity';
import { Product } from './entities/product.entity';
import type { MediaResponseDto } from '../media/media.service';

export interface FormattedProduct {
  id: string;
  sku: string;
  title: string;
  description: string | null;
  priceInKobo: number;
  numberInStock: number;
  coverImage: MediaResponseDto | null;
  gallery: (MediaResponseDto | null)[] | null;
  variation: Product['variation'];
  colorVariantNames: string[];
  colors: Color[];
  tags: Product['tags'];
  createdBy: string;
  createdAt: Date;
  deletedAt: Date | null;
}

export function getProductImageReferences(product: Product): string[] {
  return [
    ...(product.coverImage ? [product.coverImage] : []),
    ...(product.gallery ?? []),
  ];
}

export function formatProductResponse(
  product: Product,
  lookupColors: Color[] = [],
  mediaByReference: ReadonlyMap<string, MediaResponseDto> = new Map(),
): FormattedProduct {
  const paletteByHex = new Map<string, Color>();
  for (const c of [...(product.colors ?? []), ...lookupColors]) {
    paletteByHex.set(c.hex.toUpperCase(), c);
  }

  const normalizedVariation = product.variation
    ? {
        ...product.variation,
        colorValues: product.variation.colorValues?.map((hex) =>
          hex.trim().toUpperCase(),
        ),
      }
    : null;

  const variantHexes = normalizedVariation?.colorValues ?? [];
  const namesFromHexes = variantHexes
    .map((hex) => paletteByHex.get(hex)?.name)
    .filter((name): name is string => Boolean(name));

  const namesFromLinkedColors = (product.colors ?? []).map((c) => c.name);
  const colorVariantNames = Array.from(
    new Set(namesFromHexes.length ? namesFromHexes : namesFromLinkedColors),
  );

  return {
    id: product.id,
    sku: product.sku,
    title: product.title,
    description: product.description,
    priceInKobo: product.priceInKobo,
    numberInStock: product.numberInStock,
    coverImage: product.coverImage
      ? (mediaByReference.get(product.coverImage) ?? null)
      : null,
    gallery:
      product.gallery?.map(
        (reference) => mediaByReference.get(reference) ?? null,
      ) ?? null,
    variation: normalizedVariation,
    colorVariantNames,
    colors: product.colors ?? [],
    tags: product.tags ?? [],
    createdBy: product.createdBy,
    createdAt: product.createdAt,
    deletedAt: product.deletedAt,
  };
}
