import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ColorsModule } from '../products/colors/colors.module';
import { Product } from '../products/entities/product.entity';
import { AdminCollectionsController } from './admin/admin-collections.controller';
import { CollectionsService } from './collections.service';
import { Collection } from './entities/collection.entity';
import { Theme } from './entities/theme.entity';
import { StorefrontCollectionsController } from './storefront/storefront-collections.controller';
import { AuthModule } from '../auth/auth.module';
import { MediaModule } from '../media/media.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Collection, Theme, Product]),
    ColorsModule,
    AuthModule,
    MediaModule,
  ],
  controllers: [StorefrontCollectionsController, AdminCollectionsController],
  providers: [CollectionsService],
  exports: [CollectionsService, TypeOrmModule],
})
export class CollectionsModule {}
