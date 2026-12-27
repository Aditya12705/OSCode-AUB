import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { Roles } from '../auth/decorators.js';
import { parseJsonPart, validateDto } from '../common/validation.js';
import {
  extractFileField,
  extractJsonField,
  jsonAndImageInterceptor,
} from '../common/multipart.js';
import { javaIntParam } from '../common/java-params.js';
import type { ImageFile } from '../storage/storage.service.js';
import type { EventSpeakerResponse } from '../events/event.mapper.js';
import { AdminSpeakersService } from './admin-speakers.service.js';
import { SpeakerRequestDto } from './speaker.dto.js';

@Roles('ADMIN')
@Controller('api/admin/events/:eventId/speakers')
export class AdminSpeakersController {
  constructor(private readonly service: AdminSpeakersService) {}

  @Get()
  list(@Param('eventId') eventId: string): Promise<EventSpeakerResponse[]> {
    return this.service.list(javaIntParam(eventId, 'list', 'eventId', 1));
  }

  @Get(':speakerId')
  get(
    @Param('eventId') eventId: string,
    @Param('speakerId') speakerId: string,
  ): Promise<EventSpeakerResponse> {
    return this.service.get(
      javaIntParam(eventId, 'get', 'eventId', 1),
      javaIntParam(speakerId, 'get', 'speakerId', 1),
    );
  }

  @Post()
  @UseInterceptors(jsonAndImageInterceptor('speaker', 'image'))
  create(
    @Param('eventId') eventId: string,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files?: Record<string, ImageFile[]>,
  ): Promise<EventSpeakerResponse> {
    const dto = validateDto(
      SpeakerRequestDto,
      parseJsonPart<unknown>(extractJsonField(body, files, 'speaker')),
    );
    return this.service.create(
      javaIntParam(eventId, 'create', 'eventId', 1),
      dto,
      extractFileField(files, 'image'),
    );
  }

  @Put(':speakerId')
  @UseInterceptors(jsonAndImageInterceptor('speaker', 'image'))
  update(
    @Param('eventId') eventId: string,
    @Param('speakerId') speakerId: string,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files?: Record<string, ImageFile[]>,
  ): Promise<EventSpeakerResponse> {
    const dto = validateDto(
      SpeakerRequestDto,
      parseJsonPart<unknown>(extractJsonField(body, files, 'speaker')),
    );
    return this.service.update(
      javaIntParam(eventId, 'get', 'eventId', 1),
      javaIntParam(speakerId, 'get', 'speakerId', 1),
      dto,
      extractFileField(files, 'image'),
    );
  }

  @Delete(':speakerId')
  @HttpCode(204)
  async delete(
    @Param('eventId') eventId: string,
    @Param('speakerId') speakerId: string,
  ): Promise<void> {
    await this.service.delete(
      javaIntParam(eventId, 'get', 'eventId', 1),
      javaIntParam(speakerId, 'get', 'speakerId', 1),
    );
  }
}
