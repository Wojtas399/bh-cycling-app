import { useRelativeDayLabels } from '../useRelativeDayLabels';
import { renderHook } from '@testing-library/react-native';

const mockMonthsShort = ['sty', 'lut', 'mar'];

function mockT(key: string) {
  if (key === 'relativeDay.today') return 'Dziś';

  if (key === 'relativeDay.yesterday') return 'Wczoraj';

  return key === 'note.monthsShort' ? mockMonthsShort : key;
}

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: mockT }),
}));

describe('useRelativeDayLabels', () => {
  it('names today and yesterday, and the months by their short names, for every screen that dates a reading', async () => {
    const { result } = await renderHook(() => useRelativeDayLabels());

    expect(result.current).toEqual({
      today: 'Dziś',
      yesterday: 'Wczoraj',
      monthsShort: ['sty', 'lut', 'mar'],
    });
  });

  it('gives the same labels on every render', async () => {
    const { result, rerender } = await renderHook(() => useRelativeDayLabels());
    const first = result.current;

    await rerender({});

    expect(result.current).toBe(first);
  });
});
