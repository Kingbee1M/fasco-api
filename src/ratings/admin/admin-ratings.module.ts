import { Module } from '@nestjs/common';
import { AdminRatingsController } from './admin-ratings.controller';
import { AdminRatingsService } from './admin-ratings.service';

@Module({
  controllers: [AdminRatingsController],
  providers: [AdminRatingsService],
})
export class AdminRatingsModule {}
