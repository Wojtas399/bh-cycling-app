import type { CalendarItemsByDate, StoredCalendarRange } from './calendarItems';
import type { Note } from './notes';

export interface StoredMonth extends StoredCalendarRange {
  notes: Note[];
}

export interface CalendarData {
  itemsByDate: CalendarItemsByDate;
  notes: Note[];
}
