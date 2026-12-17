import { useLandscapeView } from '../useLandscapeView';
import { act, renderHook } from '@testing-library/react-native';
import { OrientationLock, lockAsync } from 'expo-screen-orientation';

jest.mock('expo-screen-orientation', () => ({
  ...jest.requireActual('expo-screen-orientation'),
  lockAsync: jest.fn(() => Promise.resolve()),
}));

const mockLockAsync = jest.mocked(lockAsync);

async function openAndTurn() {
  const view = await renderHook(() => useLandscapeView());

  await act(async () => {
    view.result.current.open();
  });
  await act(async () => {
    view.result.current.onTurned('landscape');
  });

  return view;
}

describe('useLandscapeView', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('starts closed and leaves the screen upright', async () => {
    const { result } = await renderHook(() => useLandscapeView());

    expect(result.current.isOpen).toBe(false);
    expect(result.current.showsChart).toBe(false);
    expect(mockLockAsync).not.toHaveBeenCalled();
  });

  it('opens turned sideways, whatever the rotation lock says, and holds the chart back while the screen turns', async () => {
    const { result } = await renderHook(() => useLandscapeView());

    await act(async () => {
      result.current.open();
    });

    expect(result.current.isOpen).toBe(true);
    expect(result.current.showsChart).toBe(false);
    expect(mockLockAsync).toHaveBeenLastCalledWith(OrientationLock.LANDSCAPE);
  });

  it('shows the chart once the screen has turned sideways', async () => {
    const { result } = await openAndTurn();

    expect(result.current.isOpen).toBe(true);
    expect(result.current.showsChart).toBe(true);
  });

  it('shows the chart anyway when no turn is reported', async () => {
    const { result } = await renderHook(() => useLandscapeView());

    await act(async () => {
      result.current.open();
    });
    await act(async () => {
      jest.runAllTimers();
    });

    expect(result.current.showsChart).toBe(true);
  });

  it('turns upright before it closes, so the screen below never shows sideways', async () => {
    const { result } = await openAndTurn();

    await act(async () => {
      result.current.close();
    });

    expect(mockLockAsync).toHaveBeenLastCalledWith(OrientationLock.PORTRAIT_UP);
    expect(result.current.showsChart).toBe(false);
    expect(result.current.isOpen).toBe(true);

    await act(async () => {
      result.current.onTurned('portrait');
    });

    expect(result.current.isOpen).toBe(false);
  });

  it('closes anyway when no turn is reported', async () => {
    const { result } = await openAndTurn();

    await act(async () => {
      result.current.close();
    });
    await act(async () => {
      jest.runAllTimers();
    });

    expect(result.current.isOpen).toBe(false);
  });

  it('ignores a sideways turn reported while closing', async () => {
    const { result } = await openAndTurn();

    await act(async () => {
      result.current.close();
    });
    await act(async () => {
      result.current.onTurned('landscape');
    });

    expect(result.current.isOpen).toBe(true);
    expect(result.current.showsChart).toBe(false);
  });
});
