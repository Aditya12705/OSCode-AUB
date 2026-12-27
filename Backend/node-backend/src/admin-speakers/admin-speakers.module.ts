import { Module } from '@nestjs/common';
import { AdminSpeakersController } from './admin-speakers.controller.js';
import { AdminSpeakersService } from './admin-speakers.service.js';

@Module({
  controllers: [AdminSpeakersController],
  providers: [AdminSpeakersService],
})
export class AdminSpeakersModule {}
