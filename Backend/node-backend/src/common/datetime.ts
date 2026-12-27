/**
 * Java entities use LocalDateTime against Postgres `timestamp without time zone`.
 * Prisma returns those values as JS Dates whose UTC components are the stored
 * wall-clock values. Java serializes them with ISO_LOCAL_DATE_TIME (no offset,
 * seconds always present, fractional seconds with trailing zeros trimmed).
 * JS Dates only keep milliseconds; microsecond digits are therefore lost.
 */
export function formatLocalDateTime(value: Date): string;
export function formatLocalDateTime(value: Date | null | undefined): string | null;
export function formatLocalDateTime(value: Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const iso = value.toISOString(); // yyyy-MM-ddTHH:mm:ss.sssZ
  const body = iso.slice(0, -1); // strip Z
  const dot = body.indexOf('.');
  if (dot === -1) {
    return body;
  }
  const fraction = body.slice(dot + 1).replace(/0+$/, '');
  return fraction.length > 0
    ? `${body.slice(0, dot)}.${fraction}`
    : body.slice(0, dot);
}

const LOCAL_DATE_TIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?$/;

export function isValidLocalDateTime(value: string): boolean {
  const match = LOCAL_DATE_TIME_PATTERN.exec(value);
  if (!match) {
    return false;
  }
  const [, year, month, day, hour, minute, second] = match;
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  const hh = Number(hour);
  const mm = Number(minute);
  const ss = Number(second ?? '0');
  if (m < 1 || m > 12 || d < 1 || d > 31 || hh > 23 || mm > 59 || ss > 59) {
    return false;
  }
  const probe = new Date(Date.UTC(y, m - 1, d, hh, mm, ss));
  return (
    probe.getUTCFullYear() === y &&
    probe.getUTCMonth() === m - 1 &&
    probe.getUTCDate() === d
  );
}

/**
 * Parses a Java LocalDateTime string as a wall-clock value stored without zone.
 * The returned Date carries those wall-clock components in its UTC fields.
 */
export function parseLocalDateTime(value: string): Date {
  if (!isValidLocalDateTime(value)) {
    throw new Error('Invalid local date-time');
  }
  const match = LOCAL_DATE_TIME_PATTERN.exec(value)!;
  const fraction = (match[7] ?? '').slice(0, 3).padEnd(3, '0');
  const normalized = `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6] ?? '00'}.${fraction}Z`;
  return new Date(normalized);
}

export function appTimeZone(): string {
  return (
    process.env.APP_TIME_ZONE ??
    process.env.APP_JDBC_TIME_ZONE ??
    'Asia/Kolkata'
  );
}

/**
 * Current wall-clock date-time in the configured application zone, encoded as a
 * Date whose UTC fields hold the local components (same representation used for
 * timestamps read from Postgres).
 */
export function nowLocalAt(instant: Date = new Date()): Date {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: appTimeZone(),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(instant);
  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value ?? '0');
  return new Date(
    Date.UTC(
      get('year'),
      get('month') - 1,
      get('day'),
      get('hour'),
      get('minute'),
      get('second'),
      instant.getUTCMilliseconds(),
    ),
  );
}

export function nowLocal(): Date {
  return nowLocalAt(new Date());
}

/** Converts a wall-clock Date (UTC fields = local components) to epoch ms. */
export function wallClockToEpochMs(wall: Date): number {
  const target = wall.getTime();
  let guess = target;
  for (let i = 0; i < 3; i += 1) {
    const localOfGuess = nowLocalAt(new Date(guess)).getTime();
    const diff = target - localOfGuess;
    if (diff === 0) break;
    guess += diff;
  }
  return guess;
}

/** Converts epoch ms to a wall-clock Date in the configured application zone. */
export function epochMsToWallClock(ms: number): Date {
  return nowLocalAt(new Date(ms));
}
