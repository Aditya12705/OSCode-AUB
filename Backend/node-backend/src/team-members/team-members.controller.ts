import { Controller, Get } from '@nestjs/common';
import { TeamMembersService } from './team-members.service.js';
import { TeamMemberResponse } from './team-member.mapper.js';

@Controller('api/team-members')
export class TeamMembersController {
  constructor(private readonly service: TeamMembersService) {}

  @Get()
  list(): Promise<TeamMemberResponse[]> {
    return this.service.listAll();
  }
}
