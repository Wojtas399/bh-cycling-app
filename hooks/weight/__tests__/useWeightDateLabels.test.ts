import { useWeightDateLabels } from '../useWeightDateLabels';
import { renderHook } from '@testing-library/react-native';

const mockMonthsShort = ['sty', 'lut', 'mar'];

function mockT(key: string) {
  if (key === 'weight.today') return 'dziś';

  if (key === 'weight.yesterday') return 'wczoraj';

  return key === 'note.monthsShort' ? mockMonthsShort : key;
}

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: mockT }),
}));

describe('useWeightDateLabels', () => {
  it('names today and yesterday, and the months by their short names, for the Weight card and the Waga screen alike', async () => {
    const { result } = await renderHook(() => useWeightDateLabels());

    expect(result.current).toEqual({
      today: 'dziś',
      yesterday: 'wczoraj',
      monthsShort: ['sty', 'lut', 'mar'],
    });
  });

  it('gives the same labels on every render', async () => {
    const { result, rerender } = await renderHook(() => useWeightDateLabels());
    const first = result.current;

    await rerender({});

    expect(result.current).toBe(first);
  });
});
