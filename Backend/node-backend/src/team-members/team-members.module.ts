import { Module } from '@nestjs/common';
import { TeamMembersController } from './team-members.controller.js';
import { TeamMembersService } from './team-members.service.js';
import { AdminTeamMembersController } from './admin-team-members.controller.js';

@Module({
  controllers: [TeamMembersController, AdminTeamMembersController],
  providers: [TeamMembersService],
  exports: [TeamMembersService],
})
export class TeamMembersModule {}
