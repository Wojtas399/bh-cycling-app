import { entries } from '../lib/typed.ts';
import { refuseUnlessDeviceCheckHoldsAthlete } from './deviceLockStore.ts';
import { rideUpload, testAthleteOnIntervals } from './intervals.ts';
import {
  CHECK_DATA_USAGE,
  type CheckActivity,
  type CheckDataPlan,
  type CheckEvent,
  isCheckData,
  planCheckData,
} from './support/checkData.ts';
import { loadLocalEnv } from './support/env.ts';
import type { WellnessRestoration } from './support/wellnessJournal.ts';
import {
  journalWellnessBeforeChange,
  restoreJournaledWellness,
} from './wellnessJournal.ts';
import { randomUUID } from 'node:crypto';
import * as v from 'valibot';

loadLocalEnv();

const createdSchema = v.object({ id: v.union([v.number(), v.string()]) });

type ChangingPlan = Exclude<
  CheckDataPlan,
  { action: 'help' } | { action: 'show window' }
>;

const KIND_OF_CATEGORY: Record<CheckEvent['category'], string> = {
  WORKOUT: 'Workout',
  NOTE: 'Note',
  RACE_A: 'A Race',
  RACE_B: 'B Race',
  RACE_C: 'C Race',
};

function describeEvent(event: CheckEvent): string {
  return `the ${KIND_OF_CATEGORY[event.category]} "${event.name}" on ${event.start_date_local.slice(0, 10)}, external_id ${event.external_id}`;
}

function describeActivity(activity: CheckActivity): string {
  return `the Activity "${activity.name}" on ${activity.date}, external_id ${activity.external_id}`;
}

function describeValues(values: Record<string, number>): string {
  return Object.entries(values)
    .map(([field, value]) =>
      value < 0 ? `cleared ${field}` : `${field} ${value}`,
    )
    .join(', ');
}

function describeRestorations(restorations: WellnessRestoration[]): string {
  return restorations.length === 0
    ? 'no journaled Wellness values to restore'
    : `restored ${restorations
        .map(({ date, values }) => `${date} (${describeValues(values)})`)
        .join(', ')}`;
}

function dryRun(plan: ChangingPlan): string {
  switch (plan.action) {
    case 'create event':
      return `would create ${describeEvent(plan.event)}:\n${JSON.stringify(plan.event, null, 2)}`;
    case 'upload activity':
      return `would upload ${describeActivity(plan.activity)}${plan.activity.deviceName === undefined ? '' : `, from the device "${plan.activity.deviceName}"`}, as a ${plan.activity.tcx.length}-character TCX ride.`;
    case 'write wellness':
      return `would record in the Wellness journal what ${plan.date} holds now, unless it already did, then write the Wellness Entry of ${plan.date}: ${describeValues(plan.values)}.`;
    case 'remove':
      return `would restore the values in the Wellness journal, then delete every event and Activity whose external_id starts with e2e-check- from ${plan.window.oldest} to ${plan.window.newest}.`;
  }
}

async function change(plan: ChangingPlan): Promise<string> {
  const { call, deleteInWindow, eventsPath, activitiesPath, wellnessPath } =
    testAthleteOnIntervals();

  switch (plan.action) {
    case 'create event': {
      const created = v.parse(
        createdSchema,
        await call('POST', eventsPath, plan.event),
      );

      return `created ${describeEvent(plan.event)}, id ${created.id}.`;
    }
    case 'upload activity': {
      const { activity } = plan;
      const params = new URLSearchParams({
        name: activity.name,
        external_id: activity.external_id,
        ...(activity.deviceName === undefined
          ? {}
          : { device_name: activity.deviceName }),
      });

      await call('POST', `${activitiesPath}?${params}`, rideUpload(activity));

      return `uploaded ${describeActivity(activity)}.`;
    }
    case 'write wellness':
      await journalWellnessBeforeChange(
        call,
        wellnessPath,
        plan.date,
        entries(plan.values).map(([field]) => field),
      );
      await call('PUT', `${wellnessPath}/${plan.date}`, plan.values);

      return `wrote the Wellness Entry of ${plan.date}: ${describeValues(plan.values)}.`;
    case 'remove': {
      const restorations = await restoreJournaledWellness(call, wellnessPath);
      const { events, activities } = await deleteInWindow(
        plan.window,
        isCheckData,
      );
      const names = [...events, ...activities].map(
        item => `"${item.name ?? ''}" (${item.external_id})`,
      );

      return `${describeRestorations(restorations)}, and deleted ${events.length} e2e-check- event(s) and ${activities.length} e2e-check- Activit(ies) from ${plan.window.oldest} to ${plan.window.newest}${names.length > 0 ? `: ${names.join(', ')}` : ''}.`;
    }
  }
}

function showWindow(
  plan: Extract<CheckDataPlan, { action: 'show window' }>,
): string {
  return [
    `Check data may use ${plan.window.oldest} to ${plan.window.newest}, the days the seed cleans.`,
    'The seed owns these Weight and Wellness values, which wellness may set or clear:',
    ...plan.owned.map(({ flag, days }) => `  ${flag}: ${days.join(', ')}`),
  ].join('\n');
}

const request = planCheckData(
  process.argv.slice(2),
  new Date(),
  randomUUID().slice(0, 8),
);

try {
  if ('refused' in request) {
    throw new Error(
      request.usage === undefined
        ? request.refused
        : `${request.refused}\n\n${request.usage}`,
    );
  }

  const { plan } = request;

  if (plan.action === 'help') {
    process.stdout.write(`${CHECK_DATA_USAGE}\n`);
  } else if (plan.action === 'show window') {
    process.stdout.write(`${showWindow(plan)}\n`);
  } else if (request.dryRun) {
    process.stdout.write(`E2E check data (dry run): ${dryRun(plan)}\n`);
  } else {
    refuseUnlessDeviceCheckHoldsAthlete('npm run e2e:check-data');
    process.stdout.write(`E2E check data: ${await change(plan)}\n`);
  }
} catch (error) {
  console.error(
    `E2E check data failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
}
