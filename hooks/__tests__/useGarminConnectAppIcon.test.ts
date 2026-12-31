import {
  CACHE_DIRECTORY,
  filesIn,
  mockFiles,
} from '@/test-utils/mockFileSystem';

import { useGarminConnectAppIcon } from '../useGarminConnectAppIcon';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { waitFor } from '@testing-library/react-native';

const mockWriteToFile = jest.fn<Promise<void>, [string, string]>();
const mockGetDownloadURL = jest.fn();

jest.mock('@/lib/firebase', () => ({
  auth: () => ({ currentUser: { uid: 'user-1' } }),
  storage: () => ({
    ref: (path: string) => ({
      writeToFile: (localUri: string) => mockWriteToFile(path, localUri),
      getDownloadURL: mockGetDownloadURL,
    }),
  }),
}));

const SAVED_ICON = `${CACHE_DIRECTORY}garmin-connect-app-icon.png`;

const renderIcon = () => renderHookWithClient(() => useGarminConnectAppIcon());

describe('useGarminConnectAppIcon', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockWriteToFile.mockImplementation(async (_path, localUri) => {
      mockFiles.set(localUri, 'icon');
    });
  });

  it('downloads the icon through the Storage rules and keeps only the finished file', async () => {
    const { result } = await renderIcon();

    await waitFor(() => expect(result.current).toBe(SAVED_ICON));
    expect(mockWriteToFile).toHaveBeenCalledWith(
      'brand/garmin-connect-app-icon.png',
      expect.any(String),
    );
    expect(mockGetDownloadURL).not.toHaveBeenCalled();
    expect(filesIn(CACHE_DIRECTORY)).toEqual([SAVED_ICON]);
  });

  it('shows the saved icon after a relaunch without downloading it again', async () => {
    mockFiles.set(SAVED_ICON, 'icon');

    const { result } = await renderIcon();

    await waitFor(() => expect(result.current).toBe(SAVED_ICON));
    expect(mockWriteToFile).not.toHaveBeenCalled();
  });

  it('gives no icon and leaves no half-written file when the download fails, then tries again on the next visit', async () => {
    mockWriteToFile.mockImplementationOnce(async (_path, localUri) => {
      mockFiles.set(localUri, 'half an ic');
      throw new Error('The connection dropped.');
    });

    const { result, client, unmount } = await renderIcon();

    await waitFor(() =>
      expect(client.getQueryCache().getAll()[0]?.state.status).toBe('error'),
    );
    expect(result.current).toBeUndefined();
    expect(filesIn(CACHE_DIRECTORY)).toEqual([]);

    await unmount();

    const { result: nextVisit } = await renderHookWithClient(
      () => useGarminConnectAppIcon(),
      { client },
    );

    await waitFor(() => expect(nextVisit.current).toBe(SAVED_ICON));
  });
});
