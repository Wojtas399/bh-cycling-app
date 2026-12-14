import { useLandscapeView } from '../useLandscapeView';
import { act, renderHook } from '@testing-library/react-native';
import { OrientationLock, lockAsync } from 'expo-screen-orientation';

jest.mock('expo-screen-orientation', () => ({
  ...jest.requireActual('expo-screen-orientation'),
  lockAsync: jest.fn(() => Promise.resolve()),
}));

const mockLockAsync = jest.mocked(lockAsync);

describe('useLandscapeView', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('starts closed and leaves the screen upright', async () => {
    const { result } = await renderHook(() => useLandscapeView());

    expect(result.current.isOpen).toBe(false);
    expect(mockLockAsync).not.toHaveBeenCalled();
  });

  it('opens turned sideways, whatever the rotation lock says', async () => {
    const { result } = await renderHook(() => useLandscapeView());

    await act(async () => {
      result.current.open();
    });

    expect(result.current.isOpen).toBe(true);
    expect(mockLockAsync).toHaveBeenLastCalledWith(OrientationLock.LANDSCAPE);
  });

  it('closes and turns the app upright again', async () => {
    const { result } = await renderHook(() => useLandscapeView());

    await act(async () => {
      result.current.open();
    });
    await act(async () => {
      result.current.close();
    });

    expect(result.current.isOpen).toBe(false);
    expect(mockLockAsync).toHaveBeenLastCalledWith(OrientationLock.PORTRAIT_UP);
  });
});
