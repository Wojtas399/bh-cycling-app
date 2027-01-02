import {
  CACHE_DIRECTORY,
  filesIn,
  mockFiles,
} from '@/test-utils/mockFileSystem';

import { useGarminConnectAppIcon } from '../useGarminConnectAppIcon';
import { restoreDefaultFocus } from '@/test-utils/focus';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { focusManager } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react-native';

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

async function returnToTheApp() {
  await act(async () => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
}

describe('useGarminConnectAppIcon', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockWriteToFile.mockImplementation(async (_path, localUri) => {
      mockFiles.set(localUri, 'icon');
    });
  });

  afterEach(restoreDefaultFocus);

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

  it('never downloads straight into the saved file, so a crash midway leaves no broken icon', async () => {
    const { result } = await renderIcon();

    await waitFor(() => expect(result.current).toBe(SAVED_ICON));
    expect(mockWriteToFile).not.toHaveBeenCalledWith(
      expect.any(String),
      SAVED_ICON,
    );
  });

  it('shows the saved icon after a relaunch without downloading it again', async () => {
    mockFiles.set(SAVED_ICON, 'icon');

    const { result } = await renderIcon();

    await waitFor(() => expect(result.current).toBe(SAVED_ICON));
    expect(mockWriteToFile).not.toHaveBeenCalled();
  });

  it('gives no icon and leaves no half-written file when the download fails, then tries again when the athlete returns to the app, until it has the icon', async () => {
    mockWriteToFile.mockImplementationOnce(async (_path, localUri) => {
      mockFiles.set(localUri, 'half an ic');
      throw new Error('The connection dropped.');
    });

    const { result, client } = await renderIcon();

    await waitFor(() =>
      expect(client.getQueryCache().getAll()[0]?.state.status).toBe('error'),
    );
    expect(result.current).toBeUndefined();
    expect(filesIn(CACHE_DIRECTORY)).toEqual([]);

    await returnToTheApp();

    await waitFor(() => expect(result.current).toBe(SAVED_ICON));

    await returnToTheApp();

    expect(mockWriteToFile).toHaveBeenCalledTimes(2);
  });
});
