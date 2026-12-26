import { athleteFromEnv, intervalsFromEnv } from './support/athlete.ts';
import { loadLocalEnv } from './support/env.ts';
import { seedGarmin } from './support/garminSeed.ts';
import {
  garminSeedTarget,
  stagingProjectId,
} from './support/garminSeedTarget.ts';
import {
  type SeedNote,
  type SeedPairedRide,
  type SeedRace,
  type SeedWorkout,
  planSeed,
} from './support/seedPlan.ts';
import { readFileSync } from 'node:fs';
import * as v from 'valibot';

const BASE_URL = 'https://intervals.icu/api/v1';

loadLocalEnv();

const existingItemsSchema = v.array(
  v.object({
    id: v.union([v.number(), v.string()]),
    external_id: v.nullish(v.string()),
  }),
);

const createdEventSchema = v.object({ id: v.number() });

const FIREBASERC = new URL('../.firebaserc', import.meta.url);

function requireSuiteCredentialsBeforeChangingStaging(): { email: string } {
  return athleteFromEnv();
}

function readGarminCredentials(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    throw new Error(
      'GOOGLE_APPLICATION_CREDENTIALS points at no readable JSON file.',
    );
  }
}

function personalApiKeyBasicAuth(apiKey: string): string {
  return `Basic ${Buffer.from(`API_KEY:${apiKey}`).toString('base64')}`;
}

function eventBody(event: SeedWorkout | SeedRace | SeedNote) {
  return {
    category: event.category,
    start_date_local: `${event.date}T00:00:00`,
    type: 'type' in event ? event.type : undefined,
    name: event.name,
    description: 'description' in event ? event.description : undefined,
    external_id: event.external_id,
  };
}

function rideUpload(ride: SeedPairedRide): FormData {
  const upload = new FormData();

  upload.append(
    'file',
    new Blob([ride.tcx], { type: 'application/xml' }),
    `${ride.external_id}.tcx`,
  );

  return upload;
}

try {
  const { email } = requireSuiteCredentialsBeforeChangingStaging();
  const garminTarget = garminSeedTarget({
    env: process.env,
    stagingProjectId: stagingProjectId(
      JSON.parse(readFileSync(FIREBASERC, 'utf8')),
    ),
    readCredentials: readGarminCredentials,
  });
  const { apiKey, athleteId } = intervalsFromEnv();
  const authorization = personalApiKeyBasicAuth(apiKey);
  const eventsPath = `/athlete/${athleteId}/events`;
  const activitiesPath = `/athlete/${athleteId}/activities`;
  const plan = planSeed(new Date());
  const { oldest, newest } = plan.deleteWindow;

  const call = async (
    method: string,
    path: string,
    body?: unknown,
  ): Promise<unknown> => {
    const name = `${method} ${path.split('?')[0]}`;
    const isJson = body !== undefined && !(body instanceof FormData);
    let response: Response;

    try {
      response = await fetch(`${BASE_URL}${path}`, {
        method,
        headers: {
          Authorization: authorization,
          ...(isJson ? { 'Content-Type': 'application/json' } : {}),
        },
        body: isJson ? JSON.stringify(body) : body,
      });
    } catch (error) {
      throw new Error(`${name} failed: ${String(error)}`);
    }

    const text = await response.text();

    if (!response.ok) {
      throw new Error(
        `${name} returned ${response.status} ${response.statusText}: ${text.slice(0, 300)}`,
      );
    }

    return text ? JSON.parse(text) : undefined;
  };

  const existing = v.parse(
    existingItemsSchema,
    await call('GET', `${eventsPath}?oldest=${oldest}&newest=${newest}`),
  );
  const owned = existing.filter(plan.isSeedOwned);

  for (const event of owned) {
    await call('DELETE', `${eventsPath}/${event.id}`);
  }

  const activities = v.parse(
    existingItemsSchema,
    await call(
      'GET',
      `${activitiesPath}?oldest=${oldest}&newest=${newest}T23:59:59&fields=id,external_id`,
    ),
  );
  const ownedActivities = activities.filter(plan.isSeedOwned);

  for (const activity of ownedActivities) {
    await call('DELETE', `/activity/${activity.id}`);
  }

  for (const event of Object.values(plan.events)) {
    await call('POST', eventsPath, eventBody(event));
  }

  const { ride } = plan;

  await call(
    'POST',
    `${activitiesPath}?${new URLSearchParams({ name: ride.name, device_name: ride.deviceName, external_id: ride.external_id })}`,
    rideUpload(ride),
  );

  const { completedWorkout } = plan;
  const plannedWorkout = v.parse(
    createdEventSchema,
    await call('POST', eventsPath, eventBody(completedWorkout.workout)),
  );

  await call(
    'POST',
    `${activitiesPath}?${new URLSearchParams({ name: completedWorkout.ride.name, external_id: completedWorkout.ride.external_id, paired_event_id: String(plannedWorkout.id) })}`,
    rideUpload(completedWorkout.ride),
  );

  const { weight, weightEntry } = plan;
  const wellnessPath = `/athlete/${athleteId}/wellness`;

  await call('PUT', `${wellnessPath}/${weightEntry.date}`, { weight: -1 });
  await call(
    'PUT',
    `${wellnessPath}/${plan.wellness.clearedToday.date}`,
    plan.wellness.clearedToday.values,
  );
  await call('PUT', `${wellnessPath}/${weight.date}`, {
    weight: weight.kilograms,
  });

  const wellnessDays = plan.wellness.days;

  for (const { date, values } of wellnessDays) {
    await call('PUT', `${wellnessPath}/${date}`, values);
  }

  let garminOutcome: string;

  if (garminTarget.kind === 'skip') {
    garminOutcome = `skipped the Garmin part: ${garminTarget.reason}`;
  } else {
    const seeded = await seedGarmin(plan.garmin, {
      projectId: garminTarget.projectId,
      email,
    });
    const { gapInIntervals } = plan.garmin;

    await call(
      'PUT',
      `${wellnessPath}/${gapInIntervals.date}`,
      gapInIntervals.values,
    );
    garminOutcome = `${seeded}, and cleared the resting heart rate on Intervals.icu on ${gapInIntervals.date} for Garmin to fill`;
  }

  const created = [
    ...Object.values(plan.events),
    ride,
    completedWorkout.workout,
  ]
    .map(item => `"${item.name}" on ${item.date}`)
    .join(', ');
  const latestWellness = wellnessDays[wellnessDays.length - 1];
  const latestWellnessValues = Object.entries(latestWellness.values)
    .map(([field, value]) => `${field} ${value}`)
    .join(', ');

  process.stdout.write(
    `E2E seed: deleted ${owned.length} e2e- event(s) and ${ownedActivities.length} e2e- Activit(ies) from ${oldest} to ${newest}, created ${created}, paired "${completedWorkout.ride.name}" to "${completedWorkout.workout.name}", wrote the Weight ${weight.shown} on ${weight.date}, cleared the Weight on ${weightEntry.date}, wrote Wellness on ${wellnessDays[0].date} to ${latestWellness.date}, the latest ${latestWellnessValues}, and cleared it on ${plan.wellness.clearedToday.date}.\nE2E seed: ${garminOutcome}.\n`,
  );
} catch (error) {
  console.error(
    `E2E seed failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
}
