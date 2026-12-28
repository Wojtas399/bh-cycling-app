import { entries } from '../../lib/typed.ts';
import { type SeedPlan, planSeed, rideTcx, toLocalDate } from './seedPlan.ts';
import { parseArgs } from 'node:util';

export const CHECK_DATA_PREFIX = 'e2e-check-';

export const CHECK_DATA_USAGE = `Usage: npm run e2e:check-data -- <command> [options] [--dry-run]

Changes the e2e test athlete for a device check. Every item it creates gets an
external_id that starts with e2e-check-, on a day the seed cleans, so remove or
the next seed deletes it, also after the month turns. wellness changes only the
values the seed owns, and first records each value it changes in the Wellness
journal, which remove and the next seed write back, also after the day turns.
Every command but window and help needs this worktree's device check on both
platforms: npm run e2e:lock -- take both --for "device check".

Commands:
  add workout   --name <text> --date <day> [--time HH:MM] [--type <sport>] [--description=<steps>]
  add race      --name <text> --date <day> [--priority A|B|C] [--time HH:MM] [--type <sport>] [--description=<text>]
  add note      --name <text> --date <day> [--until <day>] [--text=<text>]
  add activity  --name <text> --date <day> [--time HH:MM] [--minutes 1-360] [--watts 1-2500] [--heart-rate 30-230] [--device <name>]
  wellness      --date <day> [--weight <kg>] [--readiness <n>] [--sleep-hours <h>] [--sleep-score <n>] [--hrv <ms>] [--resting-hr <bpm>] [--hrv-sdnn <ms>]
  remove        Writes back the Wellness journal, then deletes every event and Activity whose external_id starts with e2e-check-, from a year before the days the seed cleans to their end.
  window        Prints the days check data may use, and the days the seed owns each Weight and Wellness value.
  help          Prints this.

<day> is YYYY-MM-DD, today, yesterday, tomorrow, or today+N or today-N.
A Wellness value is a positive number, or clear to remove it.
Defaults: --type Ride, --priority A, a Workout, Race or Note at 00:00, and an
Activity at 07:00 for 30 minutes at 180 W and 140 bpm, with no device.
--name may be empty for a Note only. --until is the Note's last day.
Put a value that starts with "-", such as Workout steps, after "=":
  --description="- 20m 60%".
--dry-run prints what would be sent and changes nothing. It needs no lock.`;

export interface CheckEvent {
  external_id: string;
  category: 'WORKOUT' | 'NOTE' | 'RACE_A' | 'RACE_B' | 'RACE_C';
  name: string;
  start_date_local: string;
  end_date_local?: string;
  type?: string;
  description?: string;
}

export interface CheckActivity {
  external_id: string;
  name: string;
  date: string;
  deviceName?: string;
  tcx: string;
}

const WELLNESS_OPTIONS = {
  weight: { type: 'string', field: 'weight' },
  readiness: { type: 'string', field: 'readiness' },
  'sleep-hours': { type: 'string', field: 'sleepSecs' },
  'sleep-score': { type: 'string', field: 'sleepScore' },
  hrv: { type: 'string', field: 'hrv' },
  'resting-hr': { type: 'string', field: 'restingHR' },
  'hrv-sdnn': { type: 'string', field: 'hrvSDNN' },
} as const;

type WellnessFlag = keyof typeof WELLNESS_OPTIONS;

export type WellnessField = (typeof WELLNESS_OPTIONS)[WellnessFlag]['field'];

const WELLNESS_FLAGS = entries(WELLNESS_OPTIONS).map(([flag]) => flag);

export const WELLNESS_FIELDS = entries(WELLNESS_OPTIONS).map(
  ([, option]) => option.field,
);

export const INTERVALS_CLEARS_A_WELLNESS_NUMBER_WITH = -1;

const SECONDS_PER_HOUR = 3600;

export interface DayWindow {
  oldest: string;
  newest: string;
}

const CHECK_DATA_LOOK_BACK_MONTHS = 12;

export type CheckDataPlan =
  | { action: 'create event'; event: CheckEvent }
  | { action: 'upload activity'; activity: CheckActivity }
  | {
      action: 'write wellness';
      date: string;
      values: Partial<Record<WellnessField, number>>;
    }
  | { action: 'remove'; window: DayWindow }
  | {
      action: 'show window';
      window: DayWindow;
      owned: { flag: string; days: string[] }[];
    }
  | { action: 'help' };

export type CheckDataRequest =
  | { dryRun: boolean; plan: CheckDataPlan }
  | { refused: string; usage?: string };

const OPTIONS = {
  name: { type: 'string' },
  date: { type: 'string' },
  time: { type: 'string' },
  type: { type: 'string' },
  description: { type: 'string' },
  priority: { type: 'string' },
  text: { type: 'string' },
  until: { type: 'string' },
  minutes: { type: 'string' },
  watts: { type: 'string' },
  'heart-rate': { type: 'string' },
  device: { type: 'string' },
  ...WELLNESS_OPTIONS,
  'dry-run': { type: 'boolean' },
  help: { type: 'boolean' },
} as const;

type OptionName = keyof typeof OPTIONS;

type Values = ReturnType<
  typeof parseArgs<{ options: typeof OPTIONS }>
>['values'];

const EVENT_KINDS = ['workout', 'race', 'note'] as const;

type EventKind = (typeof EVENT_KINDS)[number];

const OPTIONS_TAKEN: Record<string, readonly OptionName[]> = {
  'add workout': ['name', 'date', 'time', 'type', 'description'],
  'add race': ['name', 'date', 'time', 'type', 'description', 'priority'],
  'add note': ['name', 'date', 'until', 'text'],
  'add activity': [
    'name',
    'date',
    'time',
    'minutes',
    'watts',
    'heart-rate',
    'device',
  ],
  wellness: ['date', ...WELLNESS_FLAGS],
  remove: [],
  window: [],
  help: [],
};

const ACTIVITY_DEFAULTS = {
  time: '07:00',
  minutes: '30',
  watts: '180',
  heartRate: '140',
};

const DAY_FORMS =
  'Write YYYY-MM-DD, today, yesterday, tomorrow, or today+N or today-N for N days from today.';

class Refusal extends Error {}

class UsageError extends Refusal {}

export function isCheckData(item: { external_id?: string | null }): boolean {
  return item.external_id?.startsWith(CHECK_DATA_PREFIX) ?? false;
}

function listed(items: readonly string[], conjunction = 'and'): string {
  return items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} ${conjunction} ${items[items.length - 1]}`;
}

function dayFrom(year: number, month: number, date: number): string {
  return toLocalDate(new Date(year, month, date));
}

function partsOf(day: string): [number, number, number] {
  const [year, month, date] = day.split('-').map(Number);

  return [year, month - 1, date];
}

function parseDay(flag: string, text: string, today: Date): string {
  const named: Record<string, number> = {
    today: 0,
    tomorrow: 1,
    yesterday: -1,
  };
  const relative = /^today([+-]\d{1,3})$/.exec(text);
  const offset = relative ? Number(relative[1]) : named[text];

  if (offset !== undefined) {
    return dayFrom(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + offset,
    );
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(text) && dayFrom(...partsOf(text)) === text) {
    return text;
  }

  throw new UsageError(`${flag} "${text}" isn't a day. ${DAY_FORMS}`);
}

function dayInWindow(flag: string, text: string, today: Date): string {
  const day = parseDay(flag, text, today);
  const { oldest, newest } = planSeed(today).deleteWindow;

  if (day < oldest || day > newest) {
    throw new Refusal(
      `${day} is outside the days the seed cleans, ${oldest} to ${newest}, so the next seed wouldn't delete it. Pick a day in that window.`,
    );
  }

  return day;
}

function requiredDate(values: Values): string {
  if (values.date === undefined) throw new UsageError('--date is required.');

  return values.date;
}

function requiredName(values: Values, blankAllowed: boolean): string {
  if (
    values.name === undefined ||
    (!blankAllowed && values.name.trim() === '')
  ) {
    throw new UsageError('--name is required.');
  }

  return values.name;
}

function parseTime(text: string): string {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) {
    throw new UsageError(
      `--time "${text}" isn't a time. Write HH:MM, such as 07:30.`,
    );
  }

  return text;
}

function startOf(day: string, time = '00:00'): string {
  return `${day}T${time}:00`;
}

function parseSport(text = 'Ride'): string {
  if (!/^[A-Za-z]+$/.test(text)) {
    throw new UsageError(
      `--type "${text}" isn't an Intervals.icu sport, such as Ride, Run or VirtualRide.`,
    );
  }

  return text;
}

function eventCategoryOfRacePriority(priority = 'A'): CheckEvent['category'] {
  const categories: Record<string, CheckEvent['category']> = {
    A: 'RACE_A',
    B: 'RACE_B',
    C: 'RACE_C',
  };
  const category = categories[priority.toUpperCase()];

  if (!category) {
    throw new UsageError(`--priority "${priority}" isn't A, B or C.`);
  }

  return category;
}

function wholeNumber(
  flag: string,
  text: string,
  { min, max }: { min: number; max: number },
): number {
  const value = Number(text);

  if (!/^\d+$/.test(text) || value < min || value > max) {
    throw new UsageError(
      `${flag} "${text}" isn't a whole number from ${min} to ${max}.`,
    );
  }

  return value;
}

function lastNoteDay(until: string, first: string, today: Date): string {
  const last = dayInWindow('--until', until, today);

  if (last < first) {
    throw new Refusal(`--until ${last} is before --date ${first}.`);
  }

  return last;
}

function dayAfter(day: string): string {
  const [year, month, date] = partsOf(day);

  return dayFrom(year, month, date + 1);
}

function checkDataSweepWindow(today: Date): DayWindow {
  const { oldest, newest } = planSeed(today).deleteWindow;
  const [year, month] = partsOf(oldest);

  return {
    oldest: dayFrom(year, month - CHECK_DATA_LOOK_BACK_MONTHS, 1),
    newest,
  };
}

export function checkDataBeforeSeedWindow(today: Date): DayWindow {
  const [year, month, date] = partsOf(planSeed(today).deleteWindow.oldest);

  return {
    oldest: checkDataSweepWindow(today).oldest,
    newest: dayFrom(year, month, date - 1),
  };
}

function planEvent(
  kind: EventKind,
  values: Values,
  today: Date,
  unique: string,
): CheckEvent {
  const day = dayInWindow('--date', requiredDate(values), today);
  const base = {
    external_id: `${CHECK_DATA_PREFIX}${kind}-${unique}`,
    name: requiredName(values, kind === 'note'),
    start_date_local: startOf(
      day,
      values.time === undefined ? undefined : parseTime(values.time),
    ),
  };

  if (kind === 'note') {
    return {
      ...base,
      category: 'NOTE',
      ...(values.until === undefined
        ? {}
        : {
            end_date_local: startOf(
              dayAfter(lastNoteDay(values.until, day, today)),
            ),
          }),
      ...(values.text === undefined ? {} : { description: values.text }),
    };
  }

  return {
    ...base,
    category:
      kind === 'race'
        ? eventCategoryOfRacePriority(values.priority)
        : 'WORKOUT',
    type: parseSport(values.type),
    ...(values.description === undefined
      ? {}
      : { description: values.description }),
  };
}

function planActivity(
  values: Values,
  today: Date,
  unique: string,
): CheckActivity {
  const date = dayInWindow('--date', requiredDate(values), today);
  const name = requiredName(values, false);
  const [hours, minutes] = parseTime(values.time ?? ACTIVITY_DEFAULTS.time)
    .split(':')
    .map(Number);
  const effort = {
    seconds:
      60 *
      wholeNumber('--minutes', values.minutes ?? ACTIVITY_DEFAULTS.minutes, {
        min: 1,
        max: 360,
      }),
    watts: wholeNumber('--watts', values.watts ?? ACTIVITY_DEFAULTS.watts, {
      min: 1,
      max: 2500,
    }),
    heartRate: wholeNumber(
      '--heart-rate',
      values['heart-rate'] ?? ACTIVITY_DEFAULTS.heartRate,
      { min: 30, max: 230 },
    ),
  };

  return {
    external_id: `${CHECK_DATA_PREFIX}activity-${unique}`,
    name,
    date,
    ...(values.device === undefined ? {} : { deviceName: values.device }),
    tcx: rideTcx(new Date(...partsOf(date), hours, minutes), [effort]),
  };
}

function seedOwnedDays(seed: SeedPlan, field: WellnessField): string[] {
  const written = [
    ...seed.wellness.days,
    seed.wellness.clearedToday,
    { date: seed.weight.date, values: { weight: seed.weight.kilograms } },
    {
      date: seed.weightEntry.date,
      values: { weight: INTERVALS_CLEARS_A_WELLNESS_NUMBER_WITH },
    },
  ];
  const days = written.flatMap(day =>
    Object.hasOwn(day.values, field) ? [day.date] : [],
  );

  return [...new Set(days)].sort();
}

function wellnessValue(flag: WellnessFlag, text: string): number {
  if (text === 'clear') return INTERVALS_CLEARS_A_WELLNESS_NUMBER_WITH;

  const value = Number(text);

  if (!/^\d+(\.\d+)?$/.test(text) || value <= 0) {
    throw new UsageError(
      `--${flag} "${text}" isn't a positive number or clear.`,
    );
  }

  return flag === 'sleep-hours' ? Math.round(value * SECONDS_PER_HOUR) : value;
}

function planWellness(values: Values, today: Date): CheckDataPlan {
  const date = parseDay('--date', requiredDate(values), today);
  const seed = planSeed(today);
  const named = WELLNESS_FLAGS.flatMap(flag => {
    const text = values[flag];

    return text === undefined ? [] : [{ flag, text }];
  });

  if (named.length === 0) {
    throw new UsageError(
      `Name at least one value to set or clear: ${listed(
        WELLNESS_FLAGS.map(flag => `--${flag}`),
        'or',
      )}.`,
    );
  }

  const written: Partial<Record<WellnessField, number>> = {};

  for (const { flag, text } of named) {
    const { field } = WELLNESS_OPTIONS[flag];
    const owned = seedOwnedDays(seed, field);
    const value = wellnessValue(flag, text);

    if (!owned.includes(date)) {
      throw new Refusal(
        `The seed doesn't own --${flag} on ${date}, and check data changes only what the seed owns. It owns --${flag} on ${listed(owned)}.`,
      );
    }

    written[field] = value;
  }

  return { action: 'write wellness', date, values: written };
}

function showWindow(today: Date): CheckDataPlan {
  const seed = planSeed(today);

  return {
    action: 'show window',
    window: seed.deleteWindow,
    owned: WELLNESS_FLAGS.map(flag => ({
      flag: `--${flag}`,
      days: seedOwnedDays(seed, WELLNESS_OPTIONS[flag].field),
    })),
  };
}

function isEventKind(kind: string): kind is EventKind {
  return EVENT_KINDS.some(eventKind => eventKind === kind);
}

function planAdd(
  kind: string,
  values: Values,
  today: Date,
  unique: string,
): CheckDataPlan {
  if (kind === 'activity') {
    return {
      action: 'upload activity',
      activity: planActivity(values, today, unique),
    };
  }

  if (isEventKind(kind)) {
    return {
      action: 'create event',
      event: planEvent(kind, values, today, unique),
    };
  }

  throw new UsageError(
    kind === ''
      ? 'add needs a kind: workout, race, note or activity.'
      : `add takes workout, race, note or activity, not "${kind}".`,
  );
}

function commandOf(positionals: readonly string[]): {
  name: string;
  kind: string;
} {
  const [command, ...rest] = positionals;

  if (command === undefined) {
    throw new UsageError(
      'Name a command: add, wellness, remove, window or help.',
    );
  }

  if (command !== 'add' && !(command in OPTIONS_TAKEN)) {
    throw new UsageError(`Unknown command "${command}".`);
  }

  const [kind = '', ...extra] = command === 'add' ? rest : ['', ...rest];

  if (extra.length > 0) throw new UsageError(`Unexpected "${extra[0]}".`);

  return { name: command === 'add' ? `add ${kind}` : command, kind };
}

function refuseOptionsNotTaken(command: string, values: Values): void {
  const taken = OPTIONS_TAKEN[command];

  if (taken === undefined) return;

  const notTaken = Object.keys(values).find(
    option =>
      option !== 'dry-run' &&
      !taken.some(takenOption => takenOption === option),
  );

  if (notTaken !== undefined) {
    throw new UsageError(
      `--${notTaken} doesn't apply to ${command}, which takes ${
        taken.length === 0
          ? 'no options'
          : listed(taken.map(option => `--${option}`))
      }.`,
    );
  }
}

function planCommand(
  positionals: readonly string[],
  values: Values,
  today: Date,
  unique: string,
): CheckDataPlan {
  if (values.help) return { action: 'help' };

  const command = commandOf(positionals);

  refuseOptionsNotTaken(command.name, values);

  switch (command.name) {
    case 'help':
      return { action: 'help' };
    case 'window':
      return showWindow(today);
    case 'remove':
      return { action: 'remove', window: checkDataSweepWindow(today) };
    case 'wellness':
      return planWellness(values, today);
    default:
      return planAdd(command.kind, values, today, unique);
  }
}

function parse(args: readonly string[]) {
  try {
    return parseArgs({
      args: [...args],
      allowPositionals: true,
      options: OPTIONS,
    });
  } catch (error) {
    throw new UsageError(
      error instanceof Error ? error.message : String(error),
    );
  }
}

export function planCheckData(
  args: readonly string[],
  today: Date,
  unique: string,
): CheckDataRequest {
  try {
    const { values, positionals } = parse(args);

    return {
      dryRun: values['dry-run'] ?? false,
      plan: planCommand(positionals, values, today, unique),
    };
  } catch (error) {
    if (error instanceof UsageError) {
      return { refused: error.message, usage: CHECK_DATA_USAGE };
    }

    if (error instanceof Refusal) return { refused: error.message };

    throw error;
  }
}
