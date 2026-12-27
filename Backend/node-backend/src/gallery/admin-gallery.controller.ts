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
import { GalleryRequestDto } from './gallery.dto.js';
import { GalleryService } from './gallery.service.js';
import type { GalleryResponse } from './gallery.mapper.js';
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
@Controller('api/admin/gallery')
export class AdminGalleryController {
  constructor(private readonly service: GalleryService) {}

  @Get()
  list(@Query('page') pageRaw?: string, @Query('size') sizeRaw?: string): Promise<PageResponse<GalleryResponse>> {
    return this.service.list(pageNumber(pageRaw, 0, 'page'), pageNumber(sizeRaw, 20, 'size'));
  }

  @Post()
  create(@CurrentAuth() auth: AuthContext, @Body() body: GalleryRequestDto): Promise<GalleryResponse> {
    const dto = validateDto(GalleryRequestDto, body);
    return this.service.create(auth.userId, dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() body: GalleryRequestDto): Promise<GalleryResponse> {
    const dto = validateDto(GalleryRequestDto, body);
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
  ): Promise<GalleryResponse> {
    return this.service.uploadImage(parsePositiveInt(id, 'id'), image);
  }

  @Delete(':id/image')
  @HttpCode(204)
  async removeImage(@Param('id') id: string): Promise<void> {
    await this.service.removeImage(parsePositiveInt(id, 'id'));
  }
}
