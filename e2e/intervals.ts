import { intervalsFromEnv } from './support/athlete.ts';
import * as v from 'valibot';

const BASE_URL = 'https://intervals.icu/api/v1';

const existingItemsSchema = v.array(
  v.object({
    id: v.union([v.number(), v.string()]),
    external_id: v.nullish(v.string()),
    name: v.nullish(v.string()),
  }),
);

export type ExistingItem = v.InferOutput<typeof existingItemsSchema>[number];

export interface DeletedItems {
  events: ExistingItem[];
  activities: ExistingItem[];
}

function personalApiKeyBasicAuth(apiKey: string): string {
  return `Basic ${Buffer.from(`API_KEY:${apiKey}`).toString('base64')}`;
}

export type IntervalsCall = (
  method: string,
  path: string,
  body?: unknown,
) => Promise<unknown>;

export function testAthleteOnIntervals() {
  const { apiKey, athleteId } = intervalsFromEnv();
  const authorization = personalApiKeyBasicAuth(apiKey);
  const athletePath = `/athlete/${athleteId}`;

  const call: IntervalsCall = async (method, path, body) => {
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

  const deleteInWindow = async (
    { oldest, newest }: { oldest: string; newest: string },
    isOwned: (item: ExistingItem) => boolean,
  ): Promise<DeletedItems> => {
    const events = v
      .parse(
        existingItemsSchema,
        await call(
          'GET',
          `${athletePath}/events?oldest=${oldest}&newest=${newest}`,
        ),
      )
      .filter(isOwned);

    for (const event of events) {
      await call('DELETE', `${athletePath}/events/${event.id}`);
    }

    const activities = v
      .parse(
        existingItemsSchema,
        await call(
          'GET',
          `${athletePath}/activities?oldest=${oldest}&newest=${newest}T23:59:59&fields=id,external_id,name`,
        ),
      )
      .filter(isOwned);

    for (const activity of activities) {
      await call('DELETE', `/activity/${activity.id}`);
    }

    return { events, activities };
  };

  return {
    call,
    deleteInWindow,
    eventsPath: `${athletePath}/events`,
    activitiesPath: `${athletePath}/activities`,
    wellnessPath: `${athletePath}/wellness`,
  };
}

export function rideUpload(ride: {
  external_id: string;
  tcx: string;
}): FormData {
  const upload = new FormData();

  upload.append(
    'file',
    new Blob([ride.tcx], { type: 'application/xml' }),
    `${ride.external_id}.tcx`,
  );

  return upload;
}
