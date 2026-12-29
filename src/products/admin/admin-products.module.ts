import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ColorsModule } from '../colors/colors.module';
import { Product } from '../entities/product.entity';
import { Tag } from '../../tags/entities/tag.entity';
import { AdminProductsController } from './admin-products.controller';
import { AdminProductsService } from './admin-products.service';
import { AuthModule } from '../../auth/auth.module';
import { MediaModule } from '../../media/media.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, Tag]),
    ColorsModule,
    AuthModule,
    MediaModule,
  ],
  controllers: [AdminProductsController],
  providers: [AdminProductsService],
  exports: [AdminProductsService],
})
export class AdminProductsModule {}
