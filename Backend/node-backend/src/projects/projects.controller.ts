import { Controller, Get, Param, Query } from '@nestjs/common';
import { AppException } from '../common/exceptions.js';
import { parsePositiveInt } from '../common/validation.js';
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

@Controller('api/projects')
export class ProjectsController {
  constructor(private readonly service: ProjectsService) {}

  @Get()
  list(@Query('page') pageRaw?: string, @Query('size') sizeRaw?: string): Promise<PageResponse<ProjectResponse>> {
    return this.service.list(pageNumber(pageRaw, 0, 'page'), pageNumber(sizeRaw, 20, 'size'));
  }

  @Get('event/:eventId')
  listByEvent(
    @Param('eventId') eventId: string,
    @Query('page') pageRaw?: string,
    @Query('size') sizeRaw?: string,
  ): Promise<PageResponse<ProjectResponse>> {
    return this.service.list(
      pageNumber(pageRaw, 0, 'page'),
      pageNumber(sizeRaw, 20, 'size'),
      parsePositiveInt(eventId, 'eventId'),
    );
  }
}
