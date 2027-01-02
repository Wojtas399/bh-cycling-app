import {
  deleteIfWritten,
  downloadThroughStorageRules,
} from './storageDownload';
import { queryOptions } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';

const STORAGE_PATH = 'brand/garmin-connect-app-icon.png';
const FILE_NAME = 'garmin-connect-app-icon.png';

async function loadGarminConnectAppIcon(signal: AbortSignal): Promise<string> {
  const saved = new File(Paths.cache, FILE_NAME);

  if (saved.exists) return saved.uri;

  const partial = new File(Paths.cache, `partial-${FILE_NAME}`);

  try {
    await downloadThroughStorageRules(STORAGE_PATH, partial, signal);
    partial.moveSync(saved);
  } catch (error) {
    deleteIfWritten(partial);
    throw error;
  }

  return saved.uri;
}

export const garminConnectAppIconQueryOptions = queryOptions({
  queryKey: ['garminConnectAppIcon'],
  queryFn: ({ signal }) => loadGarminConnectAppIcon(signal),
  refetchOnWindowFocus: true,
});
