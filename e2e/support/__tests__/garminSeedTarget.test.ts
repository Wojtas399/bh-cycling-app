import {
  garminSeedSkipReason,
  garminSeedTarget,
  stagingProjectId,
} from '../garminSeedTarget';

const STAGING = 'bh-cycling-staging';
const CREDENTIALS_PATH = '/Users/owner/keys/staging-admin.json';

function serviceAccountOf(projectId: string) {
  return () => ({ type: 'service_account', project_id: projectId });
}

describe('stagingProjectId', () => {
  it('reads the staging alias from .firebaserc', () => {
    expect(
      stagingProjectId({
        projects: {
          staging: STAGING,
          production: 'bh-cycling-production',
          default: STAGING,
        },
      }),
    ).toBe(STAGING);
  });

  it('fails without a staging alias', () => {
    expect(() =>
      stagingProjectId({ projects: { production: 'bh-cycling-production' } }),
    ).toThrow(/staging/);
  });
});

describe('garminSeedTarget', () => {
  it('skips the Garmin part, saying how to run it, without GOOGLE_APPLICATION_CREDENTIALS', () => {
    const readCredentials = jest.fn();

    expect(
      garminSeedTarget({ env: {}, stagingProjectId: STAGING, readCredentials }),
    ).toEqual({
      kind: 'skip',
      reason: expect.stringMatching(/GOOGLE_APPLICATION_CREDENTIALS/),
    });
    expect(readCredentials).not.toHaveBeenCalled();
  });

  it('writes to staging with staging credentials', () => {
    const readCredentials = jest.fn(serviceAccountOf(STAGING));

    expect(
      garminSeedTarget({
        env: { GOOGLE_APPLICATION_CREDENTIALS: CREDENTIALS_PATH },
        stagingProjectId: STAGING,
        readCredentials,
      }),
    ).toEqual({ kind: 'staging', projectId: STAGING });
    expect(readCredentials).toHaveBeenCalledWith(CREDENTIALS_PATH);
  });

  it('writes to staging with credentials that name no project, such as a signed-in user', () => {
    expect(
      garminSeedTarget({
        env: { GOOGLE_APPLICATION_CREDENTIALS: CREDENTIALS_PATH },
        stagingProjectId: STAGING,
        readCredentials: () => ({ type: 'authorized_user' }),
      }),
    ).toEqual({ kind: 'staging', projectId: STAGING });
  });

  it('refuses credentials for any project other than staging', () => {
    expect(() =>
      garminSeedTarget({
        env: { GOOGLE_APPLICATION_CREDENTIALS: CREDENTIALS_PATH },
        stagingProjectId: STAGING,
        readCredentials: serviceAccountOf('bh-cycling-production'),
      }),
    ).toThrow(/bh-cycling-production.*staging only/);
  });

  it.each(['GOOGLE_CLOUD_PROJECT', 'GCLOUD_PROJECT'])(
    'refuses a %s other than staging',
    variable => {
      expect(() =>
        garminSeedTarget({
          env: {
            GOOGLE_APPLICATION_CREDENTIALS: CREDENTIALS_PATH,
            [variable]: 'bh-cycling-production',
          },
          stagingProjectId: STAGING,
          readCredentials: serviceAccountOf(STAGING),
        }),
      ).toThrow(/bh-cycling-production.*staging only/);
    },
  );
});

describe('garminSeedSkipReason', () => {
  it('skips the Garmin tests when the seed had no credentials to write Garmin data', () => {
    expect(garminSeedSkipReason({})).toMatch(/GOOGLE_APPLICATION_CREDENTIALS/);
  });

  it('runs them when the seed had credentials', () => {
    expect(
      garminSeedSkipReason({
        GOOGLE_APPLICATION_CREDENTIALS: CREDENTIALS_PATH,
      }),
    ).toBe(false);
  });
});
