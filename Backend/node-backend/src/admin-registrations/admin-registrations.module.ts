import { Module } from '@nestjs/common';
import { AdminRegistrationsController } from './admin-registrations.controller.js';
import { AdminRegistrationsService } from './admin-registrations.service.js';

@Module({
  controllers: [AdminRegistrationsController],
  providers: [AdminRegistrationsService],
})
export class AdminRegistrationsModule {}
