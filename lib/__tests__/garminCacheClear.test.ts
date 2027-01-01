import { DOCUMENT_DIRECTORY, filesIn } from '@/test-utils/mockFileSystem';

import {
  isFirestoreReady,
  markCacheClearDueIfGarminSeen,
  noteGarminConnection,
  startFirestoreCacheClear,
  subscribeFirestoreReady,
} from '../garminCacheClear';

const mockClearPersistence = jest.fn<Promise<void>, []>();

jest.mock('../firebase', () => ({
  firestore: () => ({ clearPersistence: mockClearPersistence }),
}));

async function launch(): Promise<void> {
  await startFirestoreCacheClear();
}

describe('garminCacheClear', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockClearPersistence.mockResolvedValue();
  });

  it('clears the Firestore cache at the next launch once the Garmin Connection ends after it was seen', async () => {
    noteGarminConnection(true);
    noteGarminConnection(false);

    await launch();

    expect(mockClearPersistence).toHaveBeenCalledTimes(1);
  });

  it('clears it once, not at every launch after', async () => {
    noteGarminConnection(true);
    noteGarminConnection(false);

    await launch();
    await launch();

    expect(mockClearPersistence).toHaveBeenCalledTimes(1);
    expect(filesIn(DOCUMENT_DIRECTORY)).toEqual([]);
  });

  it('keeps the cache while the Garmin Connection stays, so offline starts still work', async () => {
    noteGarminConnection(true);
    noteGarminConnection(true);

    await launch();

    expect(mockClearPersistence).not.toHaveBeenCalled();
  });

  it('keeps the cache of an athlete who never had a Garmin Connection on this phone', async () => {
    noteGarminConnection(false);
    markCacheClearDueIfGarminSeen();

    await launch();

    expect(mockClearPersistence).not.toHaveBeenCalled();
  });

  it('clears it at the next launch after a sign-out, a withdrawal or a disconnect once Garmin was seen', async () => {
    noteGarminConnection(true);
    markCacheClearDueIfGarminSeen();

    await launch();

    expect(mockClearPersistence).toHaveBeenCalledTimes(1);
  });

  it('is due again when the Garmin Connection is seen and ends after a clear', async () => {
    noteGarminConnection(true);
    noteGarminConnection(false);
    await launch();

    noteGarminConnection(true);
    noteGarminConnection(false);
    await launch();

    expect(mockClearPersistence).toHaveBeenCalledTimes(2);
  });

  it('starts the app when the clear fails, and clears again at the next launch', async () => {
    noteGarminConnection(true);
    noteGarminConnection(false);
    mockClearPersistence.mockRejectedValueOnce(
      new Error('failed-precondition'),
    );

    await launch();

    expect(isFirestoreReady()).toBe(true);

    await launch();

    expect(mockClearPersistence).toHaveBeenCalledTimes(2);
  });

  it('starts at once when no clear is due', async () => {
    await launch();

    expect(isFirestoreReady()).toBe(true);
    expect(mockClearPersistence).not.toHaveBeenCalled();
  });

  describe('holding the app before the first Firestore use', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      noteGarminConnection(true);
      noteGarminConnection(false);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('holds the app until the clear finishes, telling the startup gate', async () => {
      let finish: () => void = () => {};
      const onReady = jest.fn();

      mockClearPersistence.mockReturnValue(
        new Promise(resolve => {
          finish = resolve;
        }),
      );
      subscribeFirestoreReady(onReady);

      const launched = launch();

      expect(isFirestoreReady()).toBe(false);

      finish();
      await launched;

      expect(isFirestoreReady()).toBe(true);
      expect(onReady).toHaveBeenCalled();
    });

    it('starts the app anyway when the clear hangs, and keeps it due', async () => {
      mockClearPersistence.mockReturnValueOnce(new Promise(() => {}));

      const launched = launch();

      await jest.advanceTimersByTimeAsync(3000);
      await launched;

      expect(isFirestoreReady()).toBe(true);

      await launch();

      expect(mockClearPersistence).toHaveBeenCalledTimes(2);
    });
  });
});
