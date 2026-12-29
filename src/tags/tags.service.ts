import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { Tag } from './entities/tag.entity';

@Injectable()
export class TagsService {
  constructor(
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  private normalizeName(tagName: string): string {
    const normalized = tagName.trim();
    if (!normalized) {
      throw new BadRequestException('tagName must not be empty');
    }
    return normalized;
  }

  async create(dto: CreateTagDto): Promise<Tag> {
    const tagName = this.normalizeName(dto.tagName);
    const existing = await this.tagRepository.findOne({
      where: { tagName },
      withDeleted: true,
    });
    if (existing) {
      throw new ConflictException(`Tag "${tagName}" already exists`);
    }
    return this.tagRepository.save(this.tagRepository.create({ tagName }));
  }

  findAll(): Promise<Tag[]> {
    return this.tagRepository.find({
      where: { deletedAt: IsNull() },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Tag> {
    const tag = await this.tagRepository.findOne({ where: { id } });
    if (!tag) {
      throw new NotFoundException(`Tag ${id} not found`);
    }
    return tag;
  }

  async update(id: string, dto: UpdateTagDto): Promise<Tag> {
    const tag = await this.findOne(id);
    if (dto.tagName !== undefined) {
      const tagName = this.normalizeName(dto.tagName);
      const duplicate = await this.tagRepository.findOne({
        where: { tagName },
        withDeleted: true,
      });
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException(`Tag "${tagName}" already exists`);
      }
      tag.tagName = tagName;
    }
    return this.tagRepository.save(tag);
  }

  async remove(id: string): Promise<{ deleted: true; id: string }> {
    await this.findOne(id);
    await this.tagRepository.softDelete(id);
    return { deleted: true, id };
  }
}
