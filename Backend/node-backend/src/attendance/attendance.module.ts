import { Module } from '@nestjs/common';
import { AttendanceController, PassController } from './attendance.controller.js';
import { AdminAttendanceController } from './admin-attendance.controller.js';
import { AttendanceService } from './attendance.service.js';
import { AttendanceTokenService } from './attendance-token.service.js';
import { AttendanceSessionService } from './attendance-session.service.js';
import { AdminAttendanceService } from './admin-attendance.service.js';

@Module({
  controllers: [PassController, AttendanceController, AdminAttendanceController],
  providers: [AttendanceService, AttendanceTokenService, AttendanceSessionService, AdminAttendanceService],
  exports: [AttendanceService, AttendanceTokenService, AttendanceSessionService],
})
export class AttendanceModule {}
