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
import { Roles } from '../../auth/decorators/roles.decorator';
import { Role } from '../../users/enums/role.enum';
import { DeviceGuard } from '../../auth/guards/device.guard';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { ColorsService } from './colors.service';
import { CreateColorDto } from './dto/create-color.dto';
import { UpdateColorDto } from './dto/update-color.dto';
import { ApiExampleResponse } from '../../swagger/api-example-response.decorator';

const colorExample = {
  id: '550e8400-e29b-41d4-a716-446655440014',
  name: 'Midnight Navy',
  hex: '#333673',
  createdAt: '2026-12-24T09:00:00.000Z',
  deletedAt: null,
};

@ApiTags('Admin Colors')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, DeviceGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin/colors')
export class ColorsController {
  constructor(private readonly colorsService: ColorsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a color entry for product mapping' })
  @ApiBody({
    type: CreateColorDto,
    examples: {
      color: {
        summary: 'Create a color',
        value: { name: 'Midnight Navy', hex: '#333673' },
      },
    },
  })
  @ApiExampleResponse(colorExample, 201)
  create(@Body() dto: CreateColorDto) {
    return this.colorsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all active colors' })
  @ApiExampleResponse([colorExample])
  findAll() {
    return this.colorsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single color by ID' })
  @ApiExampleResponse(colorExample)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.colorsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a color name or hex code' })
  @ApiBody({
    type: UpdateColorDto,
    examples: {
      color: {
        summary: 'Change a color name or hex code',
        value: { name: 'Deep Navy', hex: '#26346B' },
      },
    },
  })
  @ApiExampleResponse({
    ...colorExample,
    name: 'Deep Navy',
    hex: '#26346B',
  })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateColorDto) {
    return this.colorsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a color' })
  @ApiExampleResponse({
    deleted: true,
    id: '550e8400-e29b-41d4-a716-446655440014',
  })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.colorsService.remove(id);
  }
}
