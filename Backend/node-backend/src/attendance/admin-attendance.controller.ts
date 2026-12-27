import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentAuth, Roles } from '../auth/decorators.js';
import type { AuthContext } from '../auth/auth.types.js';
import { javaIntParam, javaRange, javaUuidParam } from '../common/java-params.js';
import { AdminAttendanceService } from './admin-attendance.service.js';
import { AttendanceSessionSettingsDto } from './attendance-session.dto.js';
import { AttendanceSessionService } from './attendance-session.service.js';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

class PersonalQrScanDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(8192)
  token!: string;
}

@Roles('ADMIN')
@Controller('api/admin/events/:eventId/attendance')
export class AdminAttendanceController {
  constructor(
    private readonly sessionService: AttendanceSessionService,
    private readonly attendanceService: AdminAttendanceService,
  ) {}

  @Post('scan')
  @HttpCode(200)
  scanPersonalQr(
    @Param('eventId') eventId: string,
    @Body() body: PersonalQrScanDto,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.attendanceService.scanPersonalQr(
      javaIntParam(eventId, 'scanPersonalQr', 'eventId', 1),
      auth.userId,
      body.token,
    );
  }

  @Post('session')
  @HttpCode(200)
  openSession(@Param('eventId') eventId: string) {
    return this.sessionService.openOrGet(javaIntParam(eventId, 'openSession', 'eventId', 1));
  }

  @Patch('session/settings')
  updateSettings(
    @Param('eventId') eventId: string,
    @Body() body: AttendanceSessionSettingsDto,
  ) {
    return this.sessionService.updateSettings(
      javaIntParam(eventId, 'updateSettings', 'eventId', 1),
      body,
    );
  }

  @Get('session/current')
  current(@Param('eventId') eventId: string) {
    return this.sessionService.current(javaIntParam(eventId, 'current', 'eventId', 1));
  }

  @Get()
  list(
    @Param('eventId') eventId: string,
    @Query('page') pageRaw?: string,
    @Query('size') sizeRaw?: string,
    @Query('search') search?: string,
  ) {
    const page = javaRange(pageRaw, 0, 'list', 'page', 0);
    const size = javaRange(sizeRaw, 20, 'list', 'size', 1, 100);
    return this.attendanceService.listForEvent(
      javaIntParam(eventId, 'list', 'eventId', 1),
      page,
      size,
      search,
    );
  }

  @Get('summary')
  summary(@Param('eventId') eventId: string) {
    return this.attendanceService.summary(javaIntParam(eventId, 'summary', 'eventId', 1));
  }

  @Post(':userId')
  @HttpCode(200)
  markManually(
    @Param('eventId') eventId: string,
    @Param('userId') userId: string,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.attendanceService.manuallyMark(
      javaIntParam(eventId, 'markManually', 'eventId', 1),
      javaUuidParam(userId, 'userId'),
      auth.userId,
    );
  }

  @Delete(':attendanceId')
  @HttpCode(204)
  async delete(
    @Param('eventId') eventId: string,
    @Param('attendanceId') attendanceId: string,
  ): Promise<void> {
    await this.attendanceService.delete(
      javaIntParam(eventId, 'delete', 'eventId', 1),
      javaIntParam(attendanceId, 'delete', 'attendanceId', 1),
    );
  }
}

