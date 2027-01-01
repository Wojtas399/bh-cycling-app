import { useStableSelect } from '../useStableSelect';
import { renderHook } from '@testing-library/react-native';

describe('useStableSelect', () => {
  it('compares every argument, for a select built from several', async () => {
    const combineBetween = (start: number, end: number) => (values: number[]) =>
      values.filter(value => value >= start && value <= end);
    let end = 5;
    const { result, rerender } = await renderHook(() =>
      useStableSelect(combineBetween, 1, end),
    );
    const first = result.current;

    end = 6;
    await rerender(undefined);

    expect(result.current).not.toBe(first);
    expect(result.current([0, 1, 6, 7])).toEqual([1, 6]);
  });
});
