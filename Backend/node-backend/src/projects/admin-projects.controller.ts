import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentAuth, Roles } from '../auth/decorators.js';
import type { AuthContext } from '../auth/auth.types.js';
import { AppException } from '../common/exceptions.js';
import { parsePositiveInt, validateDto } from '../common/validation.js';
import type { ImageFile } from '../storage/storage.service.js';
import { ProjectRequestDto } from './project.dto.js';
import { ProjectsService } from './projects.service.js';
import type { ProjectResponse } from './project.mapper.js';
import type { PageResponse } from '../events/events.service.js';

function pageNumber(raw: string | undefined, fallback: number, field: string): number {
  if (raw === undefined) return fallback;
  if (!/^-?\d+$/.test(raw)) {
    throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
      [field]: 'must be an integer',
    });
  }
  return Number(raw);
}

@Roles('ADMIN')
@Controller('api/admin/projects')
export class AdminProjectsController {
  constructor(private readonly service: ProjectsService) {}

  @Get()
  list(@Query('page') pageRaw?: string, @Query('size') sizeRaw?: string): Promise<PageResponse<ProjectResponse>> {
    return this.service.list(pageNumber(pageRaw, 0, 'page'), pageNumber(sizeRaw, 20, 'size'));
  }

  @Post()
  create(@CurrentAuth() auth: AuthContext, @Body() body: ProjectRequestDto): Promise<ProjectResponse> {
    const dto = validateDto(ProjectRequestDto, body);
    return this.service.create(auth.userId, dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() body: ProjectRequestDto): Promise<ProjectResponse> {
    const dto = validateDto(ProjectRequestDto, body);
    return this.service.update(parsePositiveInt(id, 'id'), dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async delete(@Param('id') id: string): Promise<void> {
    await this.service.delete(parsePositiveInt(id, 'id'));
  }

  @Post(':id/image')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 10 * 1024 * 1024 } }))
  uploadImage(
    @Param('id') id: string,
    @UploadedFile() image?: ImageFile,
  ): Promise<ProjectResponse> {
    return this.service.uploadImage(parsePositiveInt(id, 'id'), image);
  }

  @Delete(':id/image')
  @HttpCode(204)
  async removeImage(@Param('id') id: string): Promise<void> {
    await this.service.removeImage(parsePositiveInt(id, 'id'));
  }
}
