import { Module } from '@nestjs/common';
import { AttendanceModule } from '../attendance/attendance.module.js';
import { AttendanceTokenRotationScheduler } from './attendance-token-rotation.scheduler.js';

@Module({
  imports: [AttendanceModule],
  providers: [AttendanceTokenRotationScheduler],
})
export class SchedulerModule {}
