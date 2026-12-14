import { useWellnessInfoSheet } from '../useWellnessInfoSheet';
import { act, renderHook } from '@testing-library/react-native';

describe('useWellnessInfoSheet', () => {
  it('starts closed, with no section to explain', async () => {
    const { result } = await renderHook(() => useWellnessInfoSheet());

    expect(result.current.visible).toBe(false);
    expect(result.current.subject).toBeNull();
  });

  it('opens on the section whose info icon was tapped', async () => {
    const { result } = await renderHook(() => useWellnessInfoSheet());

    await act(() => result.current.open({ key: 'hrv', kind: 'sdnn' }));

    expect(result.current.visible).toBe(true);
    expect(result.current.subject).toEqual({ key: 'hrv', kind: 'sdnn' });
  });

  it('keeps the section while the sheet slides away, so its text stays on screen', async () => {
    const { result } = await renderHook(() => useWellnessInfoSheet());

    await act(() => result.current.open({ key: 'sleep' }));
    await act(() => result.current.close());

    expect(result.current.visible).toBe(false);
    expect(result.current.subject).toEqual({ key: 'sleep' });
  });
});
