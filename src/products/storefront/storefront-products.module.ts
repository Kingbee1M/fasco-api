import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ColorsModule } from '../colors/colors.module';
import { Product } from '../entities/product.entity';
import { StorefrontProductsController } from './storefront-products.controller';
import { StorefrontProductsService } from './storefront-products.service';
import { AuthModule } from '../../auth/auth.module';
import { MediaModule } from '../../media/media.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product]),
    ColorsModule,
    AuthModule,
    MediaModule,
  ],
  controllers: [StorefrontProductsController],
  providers: [StorefrontProductsService],
  exports: [StorefrontProductsService],
})
export class StorefrontProductsModule {}
