import { Module } from '@nestjs/common';
import { StorefrontRatingsController } from './storefront-ratings.controller';
import { StorefrontRatingsService } from './storefront-ratings.service';

@Module({
  controllers: [StorefrontRatingsController],
  providers: [StorefrontRatingsService],
})
export class StorefrontRatingsModule {}
