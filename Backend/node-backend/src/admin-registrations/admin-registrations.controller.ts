import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Query,
} from '@nestjs/common';
import { Roles } from '../auth/decorators.js';
import { invalidEventQuery } from '../common/exceptions.js';
import { javaIntParam, javaOptionalIntQuery, javaRange } from '../common/java-params.js';
import { javaPatternCheck } from '../common/java-validation.js';
import {
  AdminEventRegistrationResponse,
  AdminRegistrationsService,
} from './admin-registrations.service.js';
import { PageResponse } from '../events/events.service.js';

function validateListParams(
  method: string,
  pageRaw: string | undefined,
  sizeRaw: string | undefined,
  sortBy: string,
  sortOrder: string,
): { page: number; size: number } {
  const page = javaRange(pageRaw, 0, method, 'page', 0);
  const size = javaRange(sizeRaw, 20, method, 'size', 1, 100);
  javaPatternCheck(sortBy, `${method}.sortBy`, /^(registrationId|registeredAt|status)$/, '^(registrationId|registeredAt|status)$');
  javaPatternCheck(sortOrder, `${method}.sortOrder`, /^(ASC|DESC)$/i, '(?i)^(ASC|DESC)$');
  return { page, size };
}

@Roles('ADMIN')
@Controller('api/admin')
export class AdminRegistrationsController {
  constructor(private readonly service: AdminRegistrationsService) {}

  @Get('events/:eventId/registrations')
  listForEvent(
    @Param('eventId') eventId: string,
    @Query('page') pageRaw?: string,
    @Query('size') sizeRaw?: string,
    @Query('sortBy') sortBy = 'registeredAt',
    @Query('sortOrder') sortOrder = 'DESC',
  ): Promise<PageResponse<AdminEventRegistrationResponse>> {
    const { page, size } = validateListParams('listForEvent', pageRaw, sizeRaw, sortBy, sortOrder);
    return this.service.listForEvent(
      javaIntParam(eventId, 'listForEvent', 'eventId', 1),
      page,
      size,
      sortBy,
      sortOrder,
    );
  }

  @Get('registrations')
  list(
    @Query('eventId') eventIdRaw?: string,
    @Query('status') status?: string,
    @Query('page') pageRaw?: string,
    @Query('size') sizeRaw?: string,
    @Query('sortBy') sortBy = 'registeredAt',
    @Query('sortOrder') sortOrder = 'DESC',
  ): Promise<PageResponse<AdminEventRegistrationResponse>> {
    const { page, size } = validateListParams('list', pageRaw, sizeRaw, sortBy, sortOrder);
    if (eventIdRaw !== undefined && !/^-?\d+$/.test(eventIdRaw)) {
      throw new Error('Method argument type mismatch');
    }
    if (status !== undefined && status !== 'CONFIRMED') {
      throw invalidEventQuery('Unsupported registration status');
    }
    return this.service.list(
      javaOptionalIntQuery(eventIdRaw, 'list', 'eventId', 1),
      status,
      page,
      size,
      sortBy,
      sortOrder,
    );
  }

  @Get('registrations/:registrationId')
  get(
    @Param('registrationId') registrationId: string,
  ): Promise<AdminEventRegistrationResponse> {
    return this.service.get(javaIntParam(registrationId, 'get', 'registrationId', 1));
  }

  @Delete('registrations/:registrationId')
  @HttpCode(204)
  async delete(
    @Param('registrationId') registrationId: string,
  ): Promise<void> {
    await this.service.delete(javaIntParam(registrationId, 'delete', 'registrationId', 1));
  }
}
