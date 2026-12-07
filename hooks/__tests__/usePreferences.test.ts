import { usePreferences } from '../usePreferences';
import { renderHookWithClient } from '@/test-utils/queryClient';

type SnapshotListener = (
  snapshot: { data: () => Record<string, unknown> | undefined } | null,
  error?: Error,
) => void;

const mockOnSnapshot = jest.fn<() => void, [onNext: SnapshotListener]>();
const mockSet = jest.fn<Promise<void>, [data: Record<string, unknown>]>();
const mockDoc = jest.fn(() => ({ onSnapshot: mockOnSnapshot, set: mockSet }));
let mockCurrentUser: { uid: string } | null = { uid: 'user-1' };

jest.mock('@/lib/firebase', () => ({
  auth: () => ({ currentUser: mockCurrentUser }),
  firestore: () => ({ doc: mockDoc }),
}));

describe('usePreferences', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCurrentUser = { uid: 'user-1' };
    mockSet.mockResolvedValue(undefined);
  });

  it("keeps Weight off while the athlete's preferences are loading", async () => {
    const { result } = await renderHookWithClient(() => usePreferences());

    expect(result.current).toMatchObject({
      loading: true,
      weightEnabled: false,
    });
    expect(mockDoc).toHaveBeenCalledWith('users/user-1/preferences/features');
  });
});
