import { useRefetchQuery } from '../useRefetchQuery';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { settleQueries } from '@/test-utils/settle';
import { type QueryKey, useQuery } from '@tanstack/react-query';
import { act } from '@testing-library/react-native';

jest.mock('@/lib/handleIntervalsAuthError', () => ({
  handleIntervalsAuthError: jest.fn(),
}));

describe('useRefetchQuery', () => {
  it('refetches the query under the new key once the key changes', async () => {
    const fetchFirst = jest.fn().mockResolvedValue('first');
    const fetchSecond = jest.fn().mockResolvedValue('second');
    let queryKey: QueryKey = ['note', 1];
    const { result, rerender } = await renderHookWithClient(() => {
      useQuery({ queryKey: ['note', 1], queryFn: fetchFirst });
      useQuery({ queryKey: ['note', 2], queryFn: fetchSecond });

      return useRefetchQuery(queryKey);
    });

    await settleQueries();
    queryKey = ['note', 2];
    await rerender(undefined);
    await act(() => result.current());
    await settleQueries();

    expect(fetchSecond).toHaveBeenCalledTimes(2);
    expect(fetchFirst).toHaveBeenCalledTimes(1);
  });
});
