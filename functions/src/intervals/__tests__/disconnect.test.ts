import { callableRequest } from '../../../test-utils/callableRequest';
import { disconnectIntervalsHandler } from '../disconnect';
import type * as firestore from 'firebase-admin/firestore';

const mockStoredDocs = new Map<string, unknown>();

jest.mock('firebase-admin/firestore', () => ({
  getFirestore: () => ({
    doc: (path: string) => ({
      path,
      get: async () => ({
        exists: mockStoredDocs.has(path),
        data: () => mockStoredDocs.get(path),
      }),
    }),
    batch: () => {
      const deletes: string[] = [];
      const batch = {
        delete: ({ path }: { path: string }) => {
          deletes.push(path);

          return batch;
        },
        commit: async () => {
          deletes.forEach(path => mockStoredDocs.delete(path));
        },
      };

      return batch;
    },
  }),
  Timestamp: jest.requireActual<typeof firestore>('firebase-admin/firestore')
    .Timestamp,
}));

const INTEGRATION_PATH = 'users/user-1/integrations/intervals';
const CONSENT_PATH = 'users/user-1/consents/healthData';
const PREFERENCES_PATH = 'users/user-1/preferences/features';
const DISCONNECT_APP_URL = 'https://intervals.icu/api/v1/disconnect-app';

describe('disconnectIntervalsHandler', () => {
  let revocations: { url: string; integrationStored: boolean }[];

  beforeEach(() => {
    mockStoredDocs.clear();
    mockStoredDocs.set(INTEGRATION_PATH, { accessToken: 'token-1' });
    mockStoredDocs.set(CONSENT_PATH, { consentVersion: 5 });
    mockStoredDocs.set(PREFERENCES_PATH, { weightEnabled: true });
    revocations = [];
    jest.spyOn(global, 'fetch').mockImplementation(async url => {
      revocations.push({
        url: String(url),
        integrationStored: mockStoredDocs.has(INTEGRATION_PATH),
      });

      return new Response(null, { status: 200 });
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('deletes the calling user integration document', async () => {
    const result = await disconnectIntervalsHandler(
      callableRequest(undefined, { uid: 'user-1' }),
    );

    expect(mockStoredDocs.has(INTEGRATION_PATH)).toBe(false);
    expect(result).toEqual({ success: true });
  });

  it('deletes the Health Data Consent record too, so reconnecting asks for the consent again', async () => {
    await disconnectIntervalsHandler(
      callableRequest(undefined, { uid: 'user-1' }),
    );

    expect(mockStoredDocs.has(CONSENT_PATH)).toBe(false);
  });

  it("keeps the athlete's preferences, so a Health Data Consent they declined stays declined after reconnecting", async () => {
    await disconnectIntervalsHandler(
      callableRequest(undefined, { uid: 'user-1' }),
    );

    expect(mockStoredDocs.has(PREFERENCES_PATH)).toBe(true);
  });

  it('revokes the Intervals.icu token before deleting the documents', async () => {
    await disconnectIntervalsHandler(
      callableRequest(undefined, { uid: 'user-1' }),
    );

    expect(revocations).toEqual([
      { url: DISCONNECT_APP_URL, integrationStored: true },
    ]);
  });

  it('rejects a caller whose email is not verified', async () => {
    await expect(
      disconnectIntervalsHandler(
        callableRequest(undefined, {
          uid: 'user-1',
          claims: { email_verified: false },
        }),
      ),
    ).rejects.toMatchObject({ code: 'permission-denied' });

    expect(revocations).toEqual([]);
    expect([...mockStoredDocs.keys()]).toEqual([
      INTEGRATION_PATH,
      CONSENT_PATH,
      PREFERENCES_PATH,
    ]);
  });

  it('rejects an unauthenticated call', async () => {
    await expect(
      disconnectIntervalsHandler(callableRequest(undefined)),
    ).rejects.toMatchObject({ code: 'unauthenticated' });

    expect(revocations).toEqual([]);
    expect([...mockStoredDocs.keys()]).toEqual([
      INTEGRATION_PATH,
      CONSENT_PATH,
      PREFERENCES_PATH,
    ]);
  });
});
