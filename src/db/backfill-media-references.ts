import { DataSource, In } from 'typeorm';
import { Collection } from '../collections/entities/collection.entity';
import { Media } from '../media/entities/media.entity';
import { Color } from '../products/colors/entities/color.entity';
import { Product } from '../products/entities/product.entity';
import { Tag } from '../tags/entities/tag.entity';
import { Theme } from '../collections/entities/theme.entity';

process.loadEnvFile('.env');

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME ?? 'postgres',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE ?? 'fasco',
  entities: [Collection, Color, Media, Product, Tag, Theme],
  synchronize: false,
});

async function backfillMediaReferences(): Promise<void> {
  await dataSource.initialize();

  try {
    const productRepository = dataSource.getRepository(Product);
    const collectionRepository = dataSource.getRepository(Collection);
    const mediaRepository = dataSource.getRepository(Media);

    const [products, collections] = await Promise.all([
      productRepository.find({ withDeleted: true }),
      collectionRepository.find({ withDeleted: true }),
    ]);

    const references = [
      ...products.flatMap((product) => [
        ...(product.coverImage ? [product.coverImage] : []),
        ...(product.gallery ?? []),
      ]),
      ...collections.flatMap((collection) =>
        collection.coverImage ? [collection.coverImage] : [],
      ),
    ];
    const legacyUrls = [
      ...new Set(
        references.filter((reference) => /^https?:\/\//i.test(reference)),
      ),
    ];
    const mediaRecords =
      legacyUrls.length > 0
        ? await mediaRepository.find({
            where: { url: In(legacyUrls) },
            order: { createdAt: 'DESC' },
          })
        : [];
    const mediaIdByUrl = new Map<string, string>();

    for (const media of mediaRecords) {
      if (!mediaIdByUrl.has(media.url)) {
        mediaIdByUrl.set(media.url, media.id);
      }
    }

    const unresolvedUrls = new Set(
      legacyUrls.filter((url) => !mediaIdByUrl.has(url)),
    );
    let updatedProducts = 0;
    let updatedCollections = 0;

    for (const product of products) {
      const coverImage = product.coverImage
        ? (mediaIdByUrl.get(product.coverImage) ?? product.coverImage)
        : null;
      const gallery =
        product.gallery?.map(
          (reference) => mediaIdByUrl.get(reference) ?? reference,
        ) ?? null;

      if (
        coverImage !== product.coverImage ||
        JSON.stringify(gallery) !== JSON.stringify(product.gallery)
      ) {
        await productRepository.update(product.id, { coverImage, gallery });
        updatedProducts++;
      }
    }

    for (const collection of collections) {
      const coverImage = collection.coverImage
        ? (mediaIdByUrl.get(collection.coverImage) ?? collection.coverImage)
        : null;

      if (coverImage !== collection.coverImage) {
        await collectionRepository.update(collection.id, { coverImage });
        updatedCollections++;
      }
    }

    console.log(
      JSON.stringify(
        {
          updatedProducts,
          updatedCollections,
          unresolvedUrlCount: unresolvedUrls.size,
          unresolvedUrls: [...unresolvedUrls],
        },
        null,
        2,
      ),
    );
  } finally {
    await dataSource.destroy();
  }
}

backfillMediaReferences().catch((error: unknown) => {
  console.error('Media reference backfill failed:', error);
  process.exitCode = 1;
});
