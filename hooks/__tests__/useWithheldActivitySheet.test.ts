import { useWithheldActivitySheet } from '../useWithheldActivitySheet';
import type { WithheldActivityRef } from '@/lib/withheldActivity';
import { act, renderHook } from '@testing-library/react-native';

const STRAVA_RIDE: WithheldActivityRef = { id: '12345', source: 'strava' };

describe('useWithheldActivitySheet', () => {
  it('starts closed, with no Activity', async () => {
    const { result } = await renderHook(() => useWithheldActivitySheet());

    expect(result.current.visible).toBe(false);
    expect(result.current.activity).toBeNull();
  });

  it('opens for the tapped Activity', async () => {
    const { result } = await renderHook(() => useWithheldActivitySheet());

    await act(async () => result.current.open(STRAVA_RIDE));

    expect(result.current.visible).toBe(true);
    expect(result.current.activity).toEqual(STRAVA_RIDE);
  });

  it('keeps the Activity after closing, so its sheet can slide out', async () => {
    const { result } = await renderHook(() => useWithheldActivitySheet());

    await act(async () => result.current.open(STRAVA_RIDE));
    await act(async () => result.current.close());

    expect(result.current.visible).toBe(false);
    expect(result.current.activity).toBe(STRAVA_RIDE);
  });
});
