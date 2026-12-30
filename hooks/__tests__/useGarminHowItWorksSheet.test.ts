import { useGarminHowItWorksSheet } from '../useGarminHowItWorksSheet';
import { act, renderHook } from '@testing-library/react-native';

async function renderSheet(connectIntervals: () => void = jest.fn()) {
  return renderHook(() => useGarminHowItWorksSheet(connectIntervals));
}

describe('useGarminHowItWorksSheet', () => {
  it('starts closed', async () => {
    const { result } = await renderSheet();

    expect(result.current.visible).toBe(false);
  });

  it('opens and closes', async () => {
    const { result } = await renderSheet();

    await act(async () => result.current.open());

    expect(result.current.visible).toBe(true);

    await act(async () => result.current.close());

    expect(result.current.visible).toBe(false);
  });

  it('connects Intervals.icu only once the sheet has dismissed, so the sign-in page opens over the screen', async () => {
    const connectIntervals = jest.fn();
    const { result } = await renderSheet(connectIntervals);

    await act(async () => result.current.open());
    await act(async () => result.current.connectIntervals());

    expect(result.current.visible).toBe(false);
    expect(connectIntervals).not.toHaveBeenCalled();

    await act(async () => result.current.onDismissed());

    expect(connectIntervals).toHaveBeenCalledTimes(1);
  });

  it('connects nothing when the athlete just closes the sheet', async () => {
    const connectIntervals = jest.fn();
    const { result } = await renderSheet(connectIntervals);

    await act(async () => result.current.open());
    await act(async () => result.current.close());
    await act(async () => result.current.onDismissed());

    expect(connectIntervals).not.toHaveBeenCalled();
  });

  it('connects once, so a later dismissal does not connect again', async () => {
    const connectIntervals = jest.fn();
    const { result } = await renderSheet(connectIntervals);

    await act(async () => result.current.open());
    await act(async () => result.current.connectIntervals());
    await act(async () => result.current.onDismissed());
    await act(async () => result.current.open());
    await act(async () => result.current.close());
    await act(async () => result.current.onDismissed());

    expect(connectIntervals).toHaveBeenCalledTimes(1);
  });

  it('drops the connect when the sheet reopens before it has dismissed', async () => {
    const connectIntervals = jest.fn();
    const { result } = await renderSheet(connectIntervals);

    await act(async () => result.current.open());
    await act(async () => result.current.connectIntervals());
    await act(async () => result.current.open());
    await act(async () => result.current.close());
    await act(async () => result.current.onDismissed());

    expect(connectIntervals).not.toHaveBeenCalled();
  });
});
