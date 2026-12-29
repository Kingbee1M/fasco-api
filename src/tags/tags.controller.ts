import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiExampleResponse } from '../swagger/api-example-response.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { DeviceGuard } from '../auth/guards/device.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Role } from '../users/enums/role.enum';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { TagsService } from './tags.service';

const tagExample = {
  id: '550e8400-e29b-41d4-a716-446655440016',
  tagName: 'Linen',
  createdAt: '2026-12-24T09:00:00.000Z',
  deletedAt: null,
};

@ApiTags('Admin Tags')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, DeviceGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin/tags')
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a tag for product mapping' })
  @ApiBody({ type: CreateTagDto, examples: { tag: { value: { tagName: 'Linen' } } } })
  @ApiExampleResponse(tagExample, 201)
  create(@Body() dto: CreateTagDto) {
    return this.tagsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all active tags' })
  @ApiExampleResponse([tagExample])
  findAll() {
    return this.tagsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a tag by ID' })
  @ApiExampleResponse(tagExample)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.tagsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a tag name' })
  @ApiBody({ type: UpdateTagDto })
  @ApiExampleResponse({ ...tagExample, tagName: 'Summer Linen' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTagDto) {
    return this.tagsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a tag' })
  @ApiExampleResponse({ deleted: true, id: tagExample.id })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.tagsService.remove(id);
  }
}
