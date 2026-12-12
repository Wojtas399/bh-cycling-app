import pl from '../../i18n/locales/pl';
import { getWeekDays } from '../calendarGrid';
import { formatWeekTitle } from '../formatWeekTitle';

const { monthNamesGenitive } = pl.calendar;
const { monthsShort } = pl.note;

const WEEK_WITHIN_OCTOBER_2026 = getWeekDays(new Date(2026, 9, 7));
const WEEK_ACROSS_OCTOBER_AND_NOVEMBER_2026 = getWeekDays(
  new Date(2026, 9, 28),
);
const WEEK_ACROSS_2026_AND_2027 = getWeekDays(new Date(2026, 11, 30));

describe('formatWeekTitle', () => {
  describe('with short month names, as the Calendar header shows it', () => {
    it("names the month once for a week inside one month, as in '5 – 11 paź 2026'", () => {
      expect(formatWeekTitle(WEEK_WITHIN_OCTOBER_2026, monthsShort)).toBe(
        '5 – 11 paź 2026',
      );
    });

    it("names both months for a week across two months, as in '26 paź – 1 lis 2026'", () => {
      expect(
        formatWeekTitle(WEEK_ACROSS_OCTOBER_AND_NOVEMBER_2026, monthsShort),
      ).toBe('26 paź – 1 lis 2026');
    });

    it("names both years for a week across New Year, as in '28 gru 2026 – 3 sty 2027'", () => {
      expect(formatWeekTitle(WEEK_ACROSS_2026_AND_2027, monthsShort)).toBe(
        '28 gru 2026 – 3 sty 2027',
      );
    });
  });

  describe('with genitive month names, as a screen reader reads it', () => {
    it("reads a week inside one month as '5 – 11 października 2026'", () => {
      expect(
        formatWeekTitle(WEEK_WITHIN_OCTOBER_2026, monthNamesGenitive),
      ).toBe('5 – 11 października 2026');
    });

    it("reads a week across two months as '26 października – 1 listopada 2026'", () => {
      expect(
        formatWeekTitle(
          WEEK_ACROSS_OCTOBER_AND_NOVEMBER_2026,
          monthNamesGenitive,
        ),
      ).toBe('26 października – 1 listopada 2026');
    });

    it("reads a week across New Year as '28 grudnia 2026 – 3 stycznia 2027'", () => {
      expect(
        formatWeekTitle(WEEK_ACROSS_2026_AND_2027, monthNamesGenitive),
      ).toBe('28 grudnia 2026 – 3 stycznia 2027');
    });
  });
});
