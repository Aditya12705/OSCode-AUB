import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Roles } from '../auth/decorators.js';
import { parsePositiveInt } from '../common/validation.js';
import type { ImageFile } from '../storage/storage.service.js';
import { TeamMemberRequestDto } from './team-member.dto.js';
import { TeamMemberResponse } from './team-member.mapper.js';
import { TeamMembersService } from './team-members.service.js';

@Roles('ADMIN')
@Controller('api/admin/team-members')
export class AdminTeamMembersController {
  constructor(private readonly service: TeamMembersService) {}

  @Get()
  list(): Promise<TeamMemberResponse[]> {
    return this.service.listAll();
  }

  @Post()
  create(@Body() dto: TeamMemberRequestDto): Promise<TeamMemberResponse> {
    return this.service.create(dto);
  }

  @Put(':memberId')
  update(
    @Param('memberId') rawId: string,
    @Body() dto: TeamMemberRequestDto,
  ): Promise<TeamMemberResponse> {
    return this.service.update(parsePositiveInt(rawId, 'memberId'), dto);
  }

  @Delete(':memberId')
  @HttpCode(204)
  async delete(@Param('memberId') rawId: string): Promise<void> {
    await this.service.delete(parsePositiveInt(rawId, 'memberId'));
  }

  @Put(':memberId/image')
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadImage(
    @Param('memberId') rawId: string,
    @UploadedFile() file?: ImageFile,
  ): Promise<TeamMemberResponse> {
    return this.service.uploadImage(parsePositiveInt(rawId, 'memberId'), file);
  }

  @Delete(':memberId/image')
  @HttpCode(204)
  async removeImage(@Param('memberId') rawId: string): Promise<void> {
    await this.service.removeImage(parsePositiveInt(rawId, 'memberId'));
  }
}
