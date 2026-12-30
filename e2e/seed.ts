import { refuseIfAthleteHeldByAnotherWorktree } from './deviceLockStore.ts';
import { rideUpload, testAthleteOnIntervals } from './intervals.ts';
import { athleteFromEnv } from './support/athlete.ts';
import { checkDataBeforeSeedWindow, isCheckData } from './support/checkData.ts';
import { loadLocalEnv } from './support/env.ts';
import { seedGarmin } from './support/garminSeed.ts';
import {
  garminSeedTarget,
  stagingProjectId,
} from './support/garminSeedTarget.ts';
import {
  type SeedNote,
  type SeedRace,
  type SeedWorkout,
  planSeed,
} from './support/seedPlan.ts';
import { restoreJournaledWellness } from './wellnessJournal.ts';
import { readFileSync } from 'node:fs';
import * as v from 'valibot';

loadLocalEnv();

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

try {
  refuseIfAthleteHeldByAnotherWorktree('the seed');
  const { email } = requireSuiteCredentialsBeforeChangingStaging();
  const garminTarget = garminSeedTarget({
    env: process.env,
    stagingProjectId: stagingProjectId(
      JSON.parse(readFileSync(FIREBASERC, 'utf8')),
    ),
    readCredentials: readGarminCredentials,
  });
  const { call, deleteInWindow, eventsPath, activitiesPath, wellnessPath } =
    testAthleteOnIntervals();
  const today = new Date();
  const plan = planSeed(today);
  const { oldest, newest } = plan.deleteWindow;
  const restorations = await restoreJournaledWellness(call, wellnessPath);
  const deleted = await deleteInWindow(plan.deleteWindow, plan.isSeedOwned);
  const leftBefore = checkDataBeforeSeedWindow(today);
  const checkDataLeftBefore = await deleteInWindow(leftBefore, isCheckData);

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
    `E2E seed: restored the Wellness journal on ${restorations.length} day(s), deleted ${deleted.events.length} e2e- event(s) and ${deleted.activities.length} e2e- Activit(ies) from ${oldest} to ${newest}, and ${checkDataLeftBefore.events.length} e2e-check- event(s) and ${checkDataLeftBefore.activities.length} e2e-check- Activit(ies) from ${leftBefore.oldest} to ${leftBefore.newest}, created ${created}, paired "${completedWorkout.ride.name}" to "${completedWorkout.workout.name}", wrote the Weight ${weight.shown} on ${weight.date}, cleared the Weight on ${weightEntry.date}, wrote Wellness on ${wellnessDays[0].date} to ${latestWellness.date}, the latest ${latestWellnessValues}, and cleared it on ${plan.wellness.clearedToday.date}.\nE2E seed: ${garminOutcome}.\n`,
  );
} catch (error) {
  console.error(
    `E2E seed failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
}
