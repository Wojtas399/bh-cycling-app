import type { CalendarDay } from './calendarGrid';
import type { MonthNamesFromJanuary } from './noteDates';

export function formatWeekTitle(
  days: readonly CalendarDay[],
  monthNames: MonthNamesFromJanuary,
): string {
  const first = days[0];
  const last = days[days.length - 1];

  function dayOfMonth(day: CalendarDay): string {
    return `${day.dayOfMonth} ${monthNames[day.month]}`;
  }

  if (first.year !== last.year) {
    return `${dayOfMonth(first)} ${first.year} – ${dayOfMonth(last)} ${last.year}`;
  }

  const start =
    first.month === last.month ? `${first.dayOfMonth}` : dayOfMonth(first);

  return `${start} – ${dayOfMonth(last)} ${last.year}`;
}
