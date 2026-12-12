import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { CalendarDay } from '@/lib/calendarGrid';
import { formatMonthTitle } from '@/lib/formatMonthTitle';
import { formatWeekTitle } from '@/lib/formatWeekTitle';
import type {
  MonthNamesFromJanuary,
  WeekdayNamesFromMonday,
} from '@/lib/noteDates';

export interface CalendarTitle {
  shown: string;
  spoken: string;
}

export interface CalendarLabels {
  weekdaysShort: WeekdayNamesFromMonday;
  monthNamesGenitive: MonthNamesFromJanuary;
  month: (anchor: Date) => CalendarTitle;
  week: (days: CalendarDay[]) => CalendarTitle;
  day: (day: CalendarDay) => string;
}

export function useCalendarLabels(): CalendarLabels {
  const { t } = useTranslation(undefined, { keyPrefix: 'calendar' });
  const { t: tNote } = useTranslation(undefined, { keyPrefix: 'note' });

  return useMemo(() => {
    const monthNames = t('monthNames', { returnObjects: true });
    const monthNamesGenitive = t('monthNamesGenitive', { returnObjects: true });
    const monthNamesShort = tNote('monthsShort', { returnObjects: true });
    const weekdays = t('weekdays', { returnObjects: true });
    const weekdaysShort = t('weekdaysShort', { returnObjects: true });

    function dayOfMonth(day: CalendarDay): string {
      return `${day.dayOfMonth} ${monthNamesGenitive[day.month]}`;
    }

    return {
      weekdaysShort,
      monthNamesGenitive,
      month: anchor => {
        const title = formatMonthTitle(anchor, monthNames);

        return { shown: title, spoken: title };
      },
      week: days => ({
        shown: formatWeekTitle(days, monthNamesShort),
        spoken: formatWeekTitle(days, monthNamesGenitive),
      }),
      day: day => `${weekdays[day.weekday]}, ${dayOfMonth(day)}`,
    };
  }, [t, tNote]);
}
