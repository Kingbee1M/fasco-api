import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ColorsModule } from '../products/colors/colors.module';
import { Product } from '../products/entities/product.entity';
import { SavedProduct } from './entities/saved-product.entity';
import { SavedController } from './saved.controller';
import { SavedService } from './saved.service';
import { AuthModule } from '../auth/auth.module';
import { MediaModule } from '../media/media.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([SavedProduct, Product]),
    ColorsModule,
    AuthModule,
    MediaModule,
  ],
  controllers: [SavedController],
  providers: [SavedService],
  exports: [SavedService, TypeOrmModule],
})
export class SavedModule {}
