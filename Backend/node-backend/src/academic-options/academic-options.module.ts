import { Module } from '@nestjs/common';
import { AcademicOptionsController } from './academic-options.controller.js';
import { AcademicOptionsService } from './academic-options.service.js';

@Module({
  controllers: [AcademicOptionsController],
  providers: [AcademicOptionsService],
})
export class AcademicOptionsModule {}
