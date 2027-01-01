import { useWellnessReadoutWords } from '../useWellnessReadoutWords';
import '@/i18n';
import { renderHook } from '@testing-library/react-native';

describe('useWellnessReadoutWords', () => {
  it('names the dates like the Waga screen, and speaks durations in hours and minutes', async () => {
    const { result } = await renderHook(() => useWellnessReadoutWords());

    expect(result.current.dates).toEqual({
      today: 'Dziś',
      yesterday: 'Wczoraj',
      monthsShort: [
        'sty',
        'lut',
        'mar',
        'kwi',
        'maj',
        'cze',
        'lip',
        'sie',
        'wrz',
        'paź',
        'lis',
        'gru',
      ],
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
