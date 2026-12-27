import { Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller.js';
import { AdminProjectsController } from './admin-projects.controller.js';
import { ProjectsService } from './projects.service.js';

@Module({
  controllers: [ProjectsController, AdminProjectsController],
  providers: [ProjectsService],
})
export class ProjectsModule {}
