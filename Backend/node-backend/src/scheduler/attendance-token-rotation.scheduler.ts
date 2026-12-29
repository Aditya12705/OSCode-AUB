import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { AttendanceSessionService } from '../attendance/attendance-session.service.js';
import { nowLocal } from '../common/datetime.js';

@Injectable()
export class AttendanceTokenRotationScheduler
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(
    AttendanceTokenRotationScheduler.name,
  );
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  private stopped = false;

  constructor(private readonly sessions: AttendanceSessionService) {}

  onModuleInit(): void {
    // Serverless functions (Vercel) freeze between requests; a background
    // transaction loop there leaks DB connections and expires transactions.
    if (
      process.env.NODE_ENV === 'test' ||
      process.env.VERCEL ||
      process.env.DISABLE_ATTENDANCE_SCHEDULER === 'true'
    ) {
      return;
    }
    this.scheduleNext();
  }

  onModuleDestroy(): void {
    this.stopped = true;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private scheduleNext(): void {
    if (this.stopped) return;
    this.timer = setTimeout(() => {
      void this.rotateDueTokens().finally(() => {
        if (!this.stopped) {
          this.scheduleNext();
        }
      });
    }, 1000);
  }

  async rotateDueTokens(): Promise<void> {
    if (this.running) {
      return;
    }
    this.running = true;
    try {
      const due = await this.sessions.findDueActiveSessionIds(nowLocal());
      for (const sessionId of due) {
        try {
          await this.sessions.rotateIfDue(sessionId);
        } catch (error) {
          this.logger.error(
            `Could not rotate attendance token for session ${sessionId}`,
            error as Error,
          );
        }
      }
    } catch (error) {
      // A dropped pooled connection must not take the process down.
      this.logger.error('Could not load due attendance sessions', error as Error);
    } finally {
      this.running = false;
    }
  }
}
