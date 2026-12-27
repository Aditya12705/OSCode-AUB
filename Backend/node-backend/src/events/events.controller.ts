import { Controller, Get, Param, Query } from '@nestjs/common';
import { EventsService, PageResponse } from './events.service.js';
import type { EventResponse } from './event.mapper.js';
import { javaIntParam, javaRange } from '../common/java-params.js';


@Controller('api/events')
export class EventsController {
  constructor(private readonly service: EventsService) {}

  @Get()
  list(
    @Query('page') pageRaw?: string,
    @Query('size') sizeRaw?: string,
  ): Promise<PageResponse<EventResponse>> {
    const page = javaRange(pageRaw, 0, 'list', 'page', 0);
    const size = javaRange(sizeRaw, 20, 'list', 'size', 1, 100);
    return this.service.listPublishedEvents(page, size);
  }

  @Get(':eventId')
  get(@Param('eventId') rawId: string): Promise<EventResponse> {
    return this.service.getPublishedEvent(javaIntParam(rawId, 'get', 'eventId', 1));
  }
}
