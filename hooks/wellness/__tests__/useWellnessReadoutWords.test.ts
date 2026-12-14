import { useWellnessReadoutWords } from '../useWellnessReadoutWords';
import { renderHook } from '@testing-library/react-native';

const mockMonthsShort = ['sty', 'lut', 'mar'];

function mockT(key: string, options?: Record<string, unknown>) {
  switch (key) {
    case 'relativeDay.today':
      return 'Dziś';
    case 'relativeDay.yesterday':
      return 'Wczoraj';
    case 'note.monthsShort':
      return mockMonthsShort;
    case 'wellnessDetails.spoken.hours':
      return `${String(options?.hours)} godz.`;
    case 'wellnessDetails.spoken.minutes':
      return `${String(options?.minutes)} min`;
    case 'wellnessDetails.sections.readiness':
      return 'Gotowość';
    case 'wellnessDetails.sections.sleep':
      return 'Sen';
    case 'wellnessDetails.sections.sleepScore':
      return 'Ocena snu';
    case 'wellnessDetails.sections.hrv':
      return 'HRV';
    case 'wellnessDetails.sections.restingHr':
      return 'Tętno spoczynkowe';
    case 'wellnessDetails.noData':
      return 'Brak danych w tym okresie';
    case 'wellnessDetails.spoken.latest':
      return `${String(options?.section)} ${String(options?.value)}, ${String(options?.date)}`;
    case 'wellnessDetails.spoken.average':
      return `Średnia z okresu ${String(options?.average)}`;
    default:
      return key;
  }
}

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: mockT }),
}));

describe('useWellnessReadoutWords', () => {
  it('names the dates like the Waga screen, and speaks durations in hours and minutes', async () => {
    const { result } = await renderHook(() => useWellnessReadoutWords());

    expect(result.current.dates).toEqual({
      today: 'Dziś',
      yesterday: 'Wczoraj',
      monthsShort: ['sty', 'lut', 'mar'],
    });
    expect(result.current.spokenDuration.hours(7)).toBe('7 godz.');
    expect(result.current.spokenDuration.minutes(45)).toBe('45 min');
  });

  it('names each section, its missing data, and speaks its latest value and average', async () => {
    const { result } = await renderHook(() => useWellnessReadoutWords());

    expect(result.current.sectionTitles).toEqual({
      readiness: 'Gotowość',
      sleep: 'Sen',
      sleepScore: 'Ocena snu',
      hrv: 'HRV',
      restingHr: 'Tętno spoczynkowe',
    });
    expect(result.current.noData).toBe('Brak danych w tym okresie');
    expect(
      result.current.spokenLatest({
        section: 'Sen',
        value: '8 godz.',
        date: 'Dziś',
      }),
    ).toBe('Sen 8 godz., Dziś');
    expect(result.current.spokenAverage('7 godz. 45 min')).toBe(
      'Średnia z okresu 7 godz. 45 min',
    );
  });

  it('gives the same words on every render', async () => {
    const { result, rerender } = await renderHook(() =>
      useWellnessReadoutWords(),
    );
    const first = result.current;

    await rerender({});

    expect(result.current).toBe(first);
  });
});
