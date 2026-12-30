import * as v from 'valibot';

const CREDENTIALS_VARIABLE = 'GOOGLE_APPLICATION_CREDENTIALS';
const PROJECT_VARIABLES = ['GOOGLE_CLOUD_PROJECT', 'GCLOUD_PROJECT'] as const;

const NO_CREDENTIALS = `${CREDENTIALS_VARIABLE} is not set, so the seed wrote no Garmin data. Point it at the staging admin credentials, outside the repo, to seed the Garmin Connection and run the Garmin tests`;

const firebasercSchema = v.object({
  projects: v.object({ staging: v.pipe(v.string(), v.nonEmpty()) }),
});

const credentialsSchema = v.object({ project_id: v.optional(v.string()) });

type Env = Partial<Record<string, string>>;

export type GarminSeedTarget =
  | { kind: 'skip'; reason: string }
  | { kind: 'staging'; projectId: string };

export function stagingProjectId(firebaserc: unknown): string {
  const parsed = v.safeParse(firebasercSchema, firebaserc);

  if (!parsed.success) {
    throw new Error('.firebaserc names no staging project.');
  }

  return parsed.output.projects.staging;
}

export function garminSeedTarget({
  env,
  stagingProjectId,
  readCredentials,
}: {
  env: Env;
  stagingProjectId: string;
  readCredentials: (path: string) => unknown;
}): GarminSeedTarget {
  const credentialsPath = env[CREDENTIALS_VARIABLE];

  if (!credentialsPath) return { kind: 'skip', reason: NO_CREDENTIALS };

  const credentials = v.safeParse(
    credentialsSchema,
    readCredentials(credentialsPath),
  );
  const namedProjects = [
    credentials.success ? credentials.output.project_id : undefined,
    ...PROJECT_VARIABLES.map(variable => env[variable]),
  ];
  const otherProject = namedProjects.find(
    project => project !== undefined && project !== stagingProjectId,
  );

  if (otherProject !== undefined) {
    throw new Error(
      `the Garmin credentials or project point at ${otherProject}, and the seed writes to ${stagingProjectId}, staging only.`,
    );
  }

  return { kind: 'staging', projectId: stagingProjectId };
}

export function garminSeedSkipReason(env: Env): string | false {
  return env[CREDENTIALS_VARIABLE] ? false : NO_CREDENTIALS;
}
