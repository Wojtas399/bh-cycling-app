export const CACHE_DIRECTORY = 'file:///data/cache/';
export const DOCUMENT_DIRECTORY = 'file:///data/documents/';

export const mockFiles = new Map<string, string>();

jest.mock('expo-file-system', () => ({
  Paths: {
    cache: { uri: 'file:///data/cache/' },
    document: { uri: 'file:///data/documents/' },
  },
  File: class {
    uri: string;

    constructor(directory: { uri: string }, name: string) {
      this.uri = `${directory.uri}${name}`;
    }

    get exists() {
      return mockFiles.has(this.uri);
    }

    async text() {
      const text = mockFiles.get(this.uri);

      if (text === undefined) throw new Error('No such file.');

      return text;
    }

    create() {
      if (mockFiles.has(this.uri)) throw new Error('The file exists.');

      mockFiles.set(this.uri, '');
    }

    moveSync(destination: { uri: string }) {
      const text = mockFiles.get(this.uri);

      if (text === undefined) throw new Error('No such file.');

      if (mockFiles.has(destination.uri)) throw new Error('The file exists.');

      mockFiles.delete(this.uri);
      mockFiles.set(destination.uri, text);
      this.uri = destination.uri;
    }

    delete() {
      if (!mockFiles.delete(this.uri)) throw new Error('No such file.');
    }
  },
}));

beforeEach(() => {
  mockFiles.clear();
});

export function filesIn(directory: string): string[] {
  return [...mockFiles.keys()].filter(uri => uri.startsWith(directory));
}
