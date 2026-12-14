import { type LocalDateString, daysBetween } from './localDate';
import { type NoteDateLabels, formatDayMonth } from './noteDates';

export interface RelativeDayLabels extends Pick<NoteDateLabels, 'monthsShort'> {
  today: string;
  yesterday: string;
}

export function formatRelativeDay(
  date: LocalDateString,
  today: LocalDateString,
  labels: RelativeDayLabels,
): string {
  switch (daysBetween(date, today)) {
    case 0:
      return labels.today;
    case 1:
      return labels.yesterday;
    default:
      return formatDayMonth(date, today, labels.monthsShort);
  }
}
