import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ColorsController } from './colors.controller';
import { ColorsService } from './colors.service';
import { Color } from './entities/color.entity';
import { AuthModule } from '../../auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([Color]), AuthModule],
  controllers: [ColorsController],
  providers: [ColorsService],
  exports: [ColorsService, TypeOrmModule],
})
export class ColorsModule {}
