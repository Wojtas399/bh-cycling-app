import { useWellnessInfoWords } from '../useWellnessInfoWords';
import { renderHook } from '@testing-library/react-native';

function mockT(key: string, options?: Record<string, unknown>) {
  switch (key) {
    case 'wellnessDetails.info.explanations.readiness':
      return 'Gotowość mówi, czy jesteś gotowy.';
    case 'wellnessDetails.info.explanations.sleep':
      return 'Sen to czas snu.';
    case 'wellnessDetails.info.explanations.sleepScore':
      return 'Ocena snu to ocena urządzenia.';
    case 'wellnessDetails.info.explanations.hrv':
      return 'HRV to zmienność rytmu serca.';
    case 'wellnessDetails.info.explanations.restingHr':
      return 'Najniższe tętno w spoczynku.';
    case 'wellnessDetails.info.hrvKindShown':
      return `Wykres pokazuje ${String(options?.kind)}.`;
    default:
      return key;
  }
}

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: mockT }),
}));

describe('useWellnessInfoWords', () => {
  it('explains each section, and names the HRV kind the chart follows', async () => {
    const { result } = await renderHook(() => useWellnessInfoWords());

    expect(result.current.explanations).toEqual({
      readiness: 'Gotowość mówi, czy jesteś gotowy.',
      sleep: 'Sen to czas snu.',
      sleepScore: 'Ocena snu to ocena urządzenia.',
      hrv: 'HRV to zmienność rytmu serca.',
      restingHr: 'Najniższe tętno w spoczynku.',
    });
    expect(result.current.hrvKindShown('rMSSD')).toBe('Wykres pokazuje rMSSD.');
  });

  it('gives the same words on every render', async () => {
    const { result, rerender } = await renderHook(() => useWellnessInfoWords());
    const first = result.current;

    await rerender({});

    expect(result.current).toBe(first);
  });
});
