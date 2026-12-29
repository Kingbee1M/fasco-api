import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { ProfileModule } from './profile/profile.module';
import { MediaModule } from './media/media.module';
import { SavedModule } from './saved/saved.module';
import { LikesModule } from './likes/likes.module';
import { CommentsModule } from './comments/comments.module';
import { CollectionsModule } from './collections/collections.module';
import { StorefrontProductsModule } from './products/storefront/storefront-products.module';
import { AdminProductsModule } from './products/admin/admin-products.module';
import { ColorsModule } from './products/colors/colors.module';
import { RatingsModule } from './ratings/ratings.module';
import { AdminAuthModule } from './admin-auth/admin-auth.module';
import { AdminProfileModule } from './admin-profile/admin-profile.module';
import { TagsModule } from './tags/tags.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST'),
        port: Number(configService.get<string>('DB_PORT')),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_DATABASE'),
        autoLoadEntities: true,
        synchronize: true, // Use migrations instead in production
      }),
    }),
    UsersModule,
    AuthModule,
    ProfileModule,
    MediaModule,
    SavedModule,
    LikesModule,
    CommentsModule,
    CollectionsModule,
    StorefrontProductsModule,
    AdminProductsModule,
    ColorsModule,
    RatingsModule,
    AdminAuthModule,
    AdminProfileModule,
    TagsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
