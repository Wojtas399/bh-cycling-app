import { useWellnessInfoWords } from '../useWellnessInfoWords';
import '@/i18n';
import pl from '@/i18n/locales/pl';
import { renderHook } from '@testing-library/react-native';

describe('useWellnessInfoWords', () => {
  it('explains each section, and names the HRV kind the chart follows', async () => {
    const { result } = await renderHook(() => useWellnessInfoWords());

    expect(result.current.explanations).toEqual({
      readiness: pl.wellnessDetails.info.explanations.readiness,
      sleep: pl.wellnessDetails.info.explanations.sleep,
      sleepScore: pl.wellnessDetails.info.explanations.sleepScore,
      hrv: pl.wellnessDetails.info.explanations.hrv,
      restingHr: pl.wellnessDetails.info.explanations.restingHr,
    });
    expect(result.current.hrvKindShown('rMSSD')).toBe(
      'Teraz wykres pokazuje rMSSD.',
    );
  });

  it('gives the same words on every render', async () => {
    const { result, rerender } = await renderHook(() => useWellnessInfoWords());
    const first = result.current;

    await rerender({});

    expect(result.current).toBe(first);
  });
});
