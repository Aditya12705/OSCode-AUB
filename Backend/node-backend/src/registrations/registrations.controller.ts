import { Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CurrentAuth, Roles } from '../auth/decorators.js';
import type { AuthContext } from '../auth/auth.types.js';
import { javaIntParam } from '../common/java-params.js';
import {
  EventRegistrationResponse,
  RegistrationsService,
} from './registrations.service.js';

@Roles('USER', 'ADMIN')
@Controller('api/events/:eventId/registrations')
export class RegistrationsController {
  constructor(private readonly service: RegistrationsService) {}

  @Post()
  register(
    @Param('eventId') rawId: string,
    @CurrentAuth() auth: AuthContext,
  ): Promise<EventRegistrationResponse> {
    return this.service.register(javaIntParam(rawId, 'register', 'eventId', 1), auth.userId);
  }

  @Get('me')
  getMine(
    @Param('eventId') rawId: string,
    @CurrentAuth() auth: AuthContext,
  ): Promise<EventRegistrationResponse> {
    return this.service.getMyRegistration(
      javaIntParam(rawId, 'getMyRegistration', 'eventId', 1),
      auth.userId,
    );
  }

  @Delete('me')
  @HttpCode(204)
  async cancelMine(
    @Param('eventId') rawId: string,
    @CurrentAuth() auth: AuthContext,
  ): Promise<void> {
    await this.service.cancelMyRegistration(
      javaIntParam(rawId, 'cancelMyRegistration', 'eventId', 1),
      auth.userId,
    );
  }
}
