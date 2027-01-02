import { useFitnessLabels } from '../useFitnessLabels';
import '@/i18n';
import { renderHook } from '@testing-library/react-native';

describe('useFitnessLabels', () => {
  it('names today "Dziś" and the months by their short names', async () => {
    const { result } = await renderHook(() => useFitnessLabels());

    expect(result.current).toEqual({
      today: 'Dziś',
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
});
