import { jest } from '@jest/globals';
import { AttendanceTokenRotationScheduler } from './attendance-token-rotation.scheduler.js';
import { AttendanceSessionService } from '../attendance/attendance-session.service.js';

describe('AttendanceTokenRotationScheduler', () => {
  it('does not start timers in serverless environments', () => {
    const previous = process.env.VERCEL;
    process.env.VERCEL = '1';
    const spy = jest.spyOn(global, 'setTimeout');
    const scheduler = new AttendanceTokenRotationScheduler({} as AttendanceSessionService);
    scheduler.onModuleInit();
    expect(spy).not.toHaveBeenCalled();
    scheduler.onModuleDestroy();
    spy.mockRestore();
    if (previous === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = previous;
  });

  it('rotates every due active session and continues after an error', async () => {
    const rotated: string[] = [];
    const fakeService = {
      findDueActiveSessionIds: async () => ['s1', 's2', 's3'],
      rotateIfDue: async (sessionId: string) => {
        if (sessionId === 's2') {
          throw new Error('boom');
        }
        rotated.push(sessionId);
      },
    } as unknown as AttendanceSessionService;
    const scheduler = new AttendanceTokenRotationScheduler(fakeService);
    await scheduler.rotateDueTokens();
    expect(rotated).toEqual(['s1', 's3']);
  });

  it('does not overlap concurrent runs', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let calls = 0;
    const fakeService = {
      findDueActiveSessionIds: async () => {
        calls += 1;
        await gate;
        return [];
      },
      rotateIfDue: async () => undefined,
    } as unknown as AttendanceSessionService;
    const scheduler = new AttendanceTokenRotationScheduler(fakeService);
    const first = scheduler.rotateDueTokens();
    const second = scheduler.rotateDueTokens();
    release();
    await Promise.all([first, second]);
    expect(calls).toBe(1);
  });
});
