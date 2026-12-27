import { Module } from '@nestjs/common';
import { ProfilesModule } from '../profiles/profiles.module.js';
import { AdminProfilesController } from './admin-profiles.controller.js';
import { AdminProfilesService } from './admin-profiles.service.js';

@Module({
  imports: [ProfilesModule],
  controllers: [AdminProfilesController],
  providers: [AdminProfilesService],
})
export class AdminProfilesModule {}
