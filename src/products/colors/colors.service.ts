import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { Color } from './entities/color.entity';
import { CreateColorDto } from './dto/create-color.dto';
import { UpdateColorDto } from './dto/update-color.dto';

@Injectable()
export class ColorsService {
  constructor(
    @InjectRepository(Color)
    private readonly colorRepository: Repository<Color>,
  ) {}

  private normalizeHex(hex: string): string {
    return hex.trim().toUpperCase();
  }

  async create(dto: CreateColorDto): Promise<Color> {
    const normalizedHex = this.normalizeHex(dto.hex);
    const existing = await this.colorRepository.findOne({
      where: { hex: normalizedHex, deletedAt: IsNull() },
    });

    if (existing) {
      throw new ConflictException(`Color with hex ${normalizedHex} already exists`);
    }

    const color = this.colorRepository.create({
      name: dto.name.trim(),
      hex: normalizedHex,
    });

    return this.colorRepository.save(color);
  }

  async findAll(): Promise<Color[]> {
    return this.colorRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Color> {
    const color = await this.colorRepository.findOne({ where: { id } });
    if (!color) {
      throw new NotFoundException(`Color ${id} not found`);
    }
    return color;
  }

  async findByIds(ids: string[]): Promise<Color[]> {
    if (!ids.length) {
      return [];
    }
    const colors = await this.colorRepository.find({
      where: { id: In(ids) },
    });
    if (colors.length !== ids.length) {
      throw new NotFoundException('One or more color IDs were not found');
    }
    return colors;
  }

  async findByHexes(hexes: string[]): Promise<Color[]> {
    if (!hexes.length) {
      return [];
    }
    const normalized = hexes.map((h) => this.normalizeHex(h));
    return this.colorRepository.find({
      where: { hex: In(normalized) },
    });
  }

  async update(id: string, dto: UpdateColorDto): Promise<Color> {
    const color = await this.findOne(id);

    if (dto.hex !== undefined) {
      const normalizedHex = this.normalizeHex(dto.hex);
      const duplicate = await this.colorRepository.findOne({
        where: { hex: normalizedHex },
      });
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException(`Color with hex ${normalizedHex} already exists`);
      }
      color.hex = normalizedHex;
    }

    if (dto.name !== undefined) {
      color.name = dto.name.trim();
    }

    return this.colorRepository.save(color);
  }

  async remove(id: string): Promise<{ deleted: true; id: string }> {
    await this.findOne(id);
    await this.colorRepository.softDelete(id);
    return { deleted: true, id };
  }
}