import { useRelativeDayLabels } from '../useRelativeDayLabels';
import '@/i18n';
import { renderHook } from '@testing-library/react-native';

describe('useRelativeDayLabels', () => {
  it('names today and yesterday, and the months by their short names, for every screen that dates a reading', async () => {
    const { result } = await renderHook(() => useRelativeDayLabels());

    expect(result.current).toEqual({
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
  });

  it('gives the same labels on every render', async () => {
    const { result, rerender } = await renderHook(() => useRelativeDayLabels());
    const first = result.current;

    await rerender({});

    expect(result.current).toBe(first);
  });
});
