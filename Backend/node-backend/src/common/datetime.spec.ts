import {
  formatLocalDateTime,
  isValidLocalDateTime,
  nowLocalAt,
  parseLocalDateTime,
} from './datetime.js';

describe('LocalDateTime parity', () => {
  it('formats like Java ISO_LOCAL_DATE_TIME (seconds always, trimmed fraction)', () => {
    expect(formatLocalDateTime(new Date('2026-01-15T10:30:00.000Z'))).toBe(
      '2026-01-15T10:30:00',
    );
    expect(formatLocalDateTime(new Date('2026-01-15T10:30:05.100Z'))).toBe(
      '2026-01-15T10:30:05.1',
    );
    expect(formatLocalDateTime(new Date('2026-01-15T10:30:05.123Z'))).toBe(
      '2026-01-15T10:30:05.123',
    );
  });

  it('parses wall-clock strings without applying a zone shift', () => {
    expect(parseLocalDateTime('2026-01-15T10:30:05').toISOString()).toBe(
      '2026-01-15T10:30:05.000Z',
    );
    expect(parseLocalDateTime('2026-01-15T10:30:05.123').toISOString()).toBe(
      '2026-01-15T10:30:05.123Z',
    );
    expect(parseLocalDateTime('2026-01-15T10:30').toISOString()).toBe(
      '2026-01-15T10:30:00.000Z',
    );
    expect(isValidLocalDateTime('2026-02-30T10:00:00')).toBe(false);
    expect(isValidLocalDateTime('2026-01-15T10:30:05.123456')).toBe(true);
  });

  it('computes now in Asia/Kolkata wall-clock time', () => {
    const instant = new Date('2026-01-15T05:00:00.250Z');
    expect(nowLocalAt(instant).toISOString()).toBe(
      '2026-01-15T10:30:00.250Z',
    );
    expect(formatLocalDateTime(nowLocalAt(instant))).toBe(
      '2026-01-15T10:30:00.25',
    );
  });

});
