import { useWithheldActivitySheet } from '../useWithheldActivitySheet';
import type { WithheldActivityRef } from '@/lib/withheldActivity';
import { act, renderHook } from '@testing-library/react-native';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

const STRAVA_RIDE: WithheldActivityRef = { id: '12345', source: 'strava' };
const GARMIN_RIDE: WithheldActivityRef = {
  id: '67890',
  source: 'garminConnect',
};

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

  describe('connectGarmin', () => {
    beforeEach(() => mockPush.mockClear());

    it('opens the Garmin pre-connect screen only once the sheet has dismissed, so the screen is not hidden under the sheet', async () => {
      const { result } = await renderHook(() => useWithheldActivitySheet());

      await act(async () => result.current.open(GARMIN_RIDE));
      await act(async () => result.current.connectGarmin());

      expect(result.current.visible).toBe(false);
      expect(mockPush).not.toHaveBeenCalled();

      await act(async () => result.current.onDismissed());

      expect(mockPush).toHaveBeenCalledWith('/garmin-connect');
    });

    it('opens nothing when the athlete just closes the sheet', async () => {
      const { result } = await renderHook(() => useWithheldActivitySheet());

      await act(async () => result.current.open(GARMIN_RIDE));
      await act(async () => result.current.close());
      await act(async () => result.current.onDismissed());

      expect(mockPush).not.toHaveBeenCalled();
    });

    it('opens the screen once, so a later dismissal does not open it again', async () => {
      const { result } = await renderHook(() => useWithheldActivitySheet());

      await act(async () => result.current.open(GARMIN_RIDE));
      await act(async () => result.current.connectGarmin());
      await act(async () => result.current.onDismissed());
      await act(async () => result.current.open(GARMIN_RIDE));
      await act(async () => result.current.close());
      await act(async () => result.current.onDismissed());

      expect(mockPush).toHaveBeenCalledTimes(1);
    });

    it('drops the screen when the sheet reopens before it has dismissed', async () => {
      const { result } = await renderHook(() => useWithheldActivitySheet());

      await act(async () => result.current.open(GARMIN_RIDE));
      await act(async () => result.current.connectGarmin());
      await act(async () => result.current.open(STRAVA_RIDE));
      await act(async () => result.current.close());
      await act(async () => result.current.onDismissed());

      expect(mockPush).not.toHaveBeenCalled();
    });
  });
});
