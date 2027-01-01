import {
  connectIntervals,
  disconnectIntervals,
} from '@/test-utils/intervalsConnection';

import { useNoteDetails } from '../useNoteDetails';
import {
  type IntervalsCalendarEvent,
  getCalendarEvent,
  isNotFoundError,
} from '@/lib/intervalsApi';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { waitFor } from '@testing-library/react-native';

jest.mock('@/lib/intervalsApi', () => ({
  ...jest.requireActual('@/lib/intervalsApi'),
  getCalendarEvent: jest.fn(),
}));

const mockGetCalendarEvent = jest.mocked(getCalendarEvent);

const EVENT_ID = 7;

const NOTE_EVENT: IntervalsCalendarEvent = {
  id: EVENT_ID,
  category: 'NOTE',
  name: 'Camp briefing',
  start_date_local: '2026-11-20T00:00:00',
};

function renderDetails() {
  return renderHookWithClient(() => useNoteDetails(EVENT_ID));
}

describe('useNoteDetails', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setNeedsReconnect(false);
  });

  it('is unavailable and fetches nothing when not connected', async () => {
    disconnectIntervals();

    const { result } = await renderDetails();

    expect(result.current.availability).toBe('unavailable');
    expect(mockGetCalendarEvent).not.toHaveBeenCalled();
  });

  it('loads the Note by its event id when connected', async () => {
    connectIntervals();
    mockGetCalendarEvent.mockResolvedValue(NOTE_EVENT);

    const { result } = await renderDetails();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(result.current.availability).toBe('available');
    expect(result.current.query.data).toMatchObject({
      id: EVENT_ID,
      name: 'Camp briefing',
    });
  });

  it('fails as not found when the event is not a Note', async () => {
    connectIntervals();
    mockGetCalendarEvent.mockResolvedValue({
      id: EVENT_ID,
      category: 'WORKOUT',
      name: 'Sweet spot',
      start_date_local: '2026-11-20T08:00:00',
    });

    const { result } = await renderDetails();

    await waitFor(() => expect(result.current.query.isError).toBe(true));
    expect(isNotFoundError(result.current.query.error)).toBe(true);
  });
});
