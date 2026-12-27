import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentAuth, Roles } from '../auth/decorators.js';
import type { AuthContext } from '../auth/auth.types.js';
import { parseJsonPart, validateDto } from '../common/validation.js';
import {
  extractFileField,
  extractJsonField,
  jsonAndImageInterceptor,
} from '../common/multipart.js';
import { javaIntParam, javaRange } from '../common/java-params.js';
import { javaPatternCheck } from '../common/java-validation.js';
import type { ImageFile } from '../storage/storage.service.js';
import {
  EVENT_STATUSES,
  EventRequestDto,
} from '../events/event-request.dto.js';
import type { EventResponse } from '../events/event.mapper.js';
import type { PageResponse } from '../events/events.service.js';
import { AdminEventsService } from './admin-events.service.js';

@Roles('ADMIN')
@Controller('api/admin/events')
export class AdminEventsController {
  constructor(private readonly service: AdminEventsService) {}

  @Post()
  @UseInterceptors(jsonAndImageInterceptor('event', 'banner'))
  create(
    @CurrentAuth() auth: AuthContext,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files?: Record<string, ImageFile[]>,
  ): Promise<EventResponse> {
    const parsed = validateDto(
      EventRequestDto,
      parseJsonPart<unknown>(extractJsonField(body, files, 'event')),
    );
    return this.service.create(
      auth.userId,
      parsed,
      extractFileField(files, 'banner'),
    );
  }

  @Put(':eventId')
  @UseInterceptors(jsonAndImageInterceptor('event', 'banner'))
  update(
    @Param('eventId') rawId: string,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files?: Record<string, ImageFile[]>,
  ): Promise<EventResponse> {
    const parsed = validateDto(
      EventRequestDto,
      parseJsonPart<unknown>(extractJsonField(body, files, 'event')),
    );
    return this.service.update(
      javaIntParam(rawId, 'update', 'eventId', 1),
      parsed,
      extractFileField(files, 'banner'),
    );
  }

  @Patch(':eventId/publish')
  publish(@Param('eventId') rawId: string): Promise<EventResponse> {
    return this.service.publish(javaIntParam(rawId, 'publish', 'eventId', 1));
  }

  @Patch(':eventId/unpublish')
  unpublish(@Param('eventId') rawId: string): Promise<EventResponse> {
    return this.service.unpublish(javaIntParam(rawId, 'unpublish', 'eventId', 1));
  }

  @Patch(':eventId/completed')
  completed(@Param('eventId') rawId: string): Promise<EventResponse> {
    return this.service.completed(javaIntParam(rawId, 'completed', 'eventId', 1));
  }

  @Patch(':eventId/cancel')
  cancel(@Param('eventId') rawId: string): Promise<EventResponse> {
    return this.service.cancel(javaIntParam(rawId, 'cancel', 'eventId', 1));
  }

  @Delete(':eventId')
  @HttpCode(204)
  async delete(@Param('eventId') rawId: string): Promise<void> {
    await this.service.deleteEvent(javaIntParam(rawId, 'delete', 'eventId', 1));
  }

  @Get(':eventId')
  get(@Param('eventId') rawId: string): Promise<EventResponse> {
    return this.service.getById(javaIntParam(rawId, 'get', 'eventId', 1));
  }

  @Get()
  list(
    @Query('page') pageRaw?: string,
    @Query('size') sizeRaw?: string,
    @Query('sortBy') sortBy = 'startAt',
    @Query('sortOrder') sortOrder = 'ASC',
    @Query('status') status?: string,
  ): Promise<PageResponse<EventResponse>> {
    const page = javaRange(pageRaw, 0, 'list', 'page', 0);
    const size = javaRange(sizeRaw, 20, 'list', 'size', 1, 100);
    javaPatternCheck(sortBy, 'list.sortBy', /^(eventId|title|startAt|endAt|createdAt|updatedAt|status)$/, '^(eventId|title|startAt|endAt|createdAt|updatedAt|status)$');
    javaPatternCheck(sortOrder, 'list.sortOrder', /^(ASC|DESC)$/i, '(?i)^(ASC|DESC)$');
    if (status !== undefined && !(EVENT_STATUSES as readonly string[]).includes(status)) {
      throw new Error('Method argument type mismatch');
    }
    return this.service.list(page, size, sortBy, sortOrder, status);
  }
}
