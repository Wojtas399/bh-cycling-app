export type LocalDateTimeString = string;

export type LocalTimeString = string;

const pad = (value: number) => String(value).padStart(2, '0');

function asUtcMillis(local: LocalDateTimeString): number {
  const [date, time] = local.split('T');
  const [year, month, day] = date.split('-').map(Number);
  const [hours, minutes, secs = 0] = time.split(':').map(Number);

  return Date.UTC(year, month - 1, day, hours, minutes, secs);
}

export function secondsBetweenLocalDateTimes(
  from: LocalDateTimeString,
  to: LocalDateTimeString,
): number {
  return (asUtcMillis(to) - asUtcMillis(from)) / 1000;
}

export function addSecondsToLocalDateTime(
  local: LocalDateTimeString,
  seconds: number,
): LocalDateTimeString {
  const result = new Date(asUtcMillis(local) + seconds * 1000);

  return (
    `${result.getUTCFullYear()}-${pad(result.getUTCMonth() + 1)}-${pad(result.getUTCDate())}` +
    `T${pad(result.getUTCHours())}:${pad(result.getUTCMinutes())}:${pad(result.getUTCSeconds())}`
  );
}

export function formatLocalTime(local: LocalDateTimeString): string {
  const [hours, minutes] = local.split('T')[1].split(':');

  return `${Number(hours)}:${minutes}`;
}
