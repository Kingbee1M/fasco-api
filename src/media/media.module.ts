import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { v2 as cloudinary } from 'cloudinary';
import { AuthModule } from '../auth/auth.module';
import { Media } from './entities/media.entity';
import { CLOUDINARY } from './media.constants';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';

@Module({
  imports: [ConfigModule, TypeOrmModule.forFeature([Media]), AuthModule],
  controllers: [MediaController],
  providers: [
    {
      provide: CLOUDINARY,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        cloudinary.config({
          cloud_name: configService.getOrThrow<string>('CLOUDINARY_CLOUD_NAME'),
          api_key: configService.getOrThrow<string>('CLOUDINARY_API_KEY'),
          api_secret: configService.getOrThrow<string>('CLOUDINARY_API_SECRET'),
        });
        return cloudinary;
      },
    },
    MediaService,
  ],
  exports: [MediaService],
})
export class MediaModule {}