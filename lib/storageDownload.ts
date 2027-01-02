import { storage } from './firebase';
import { ignoreFailure } from './ignoreFailure';
import type { File } from 'expo-file-system';

function rethrow(error: unknown): never {
  throw error;
}

export async function downloadThroughStorageRules(
  path: string,
  file: File,
  signal: AbortSignal,
): Promise<void> {
  const download = storage().ref(path).writeToFile(file.uri);
  const finished = download.catch(rethrow);

  function cancelDownload() {
    ignoreFailure(() => download.cancel());
  }

  signal.addEventListener('abort', cancelDownload, { once: true });

  if (signal.aborted) cancelDownload();

  try {
    await finished;
  } finally {
    signal.removeEventListener('abort', cancelDownload);
  }
}

export function deleteIfWritten(file: File): void {
  if (file.exists) file.delete();
}
