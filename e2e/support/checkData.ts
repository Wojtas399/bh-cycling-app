import { planSeed, toLocalDate } from './seedPlan.ts';
import { parseArgs } from 'node:util';

export const CHECK_DATA_PREFIX = 'e2e-check-';

export interface CheckEvent {
  external_id: string;
  category: 'WORKOUT' | 'NOTE' | 'RACE_A' | 'RACE_B' | 'RACE_C';
  name: string;
  start_date_local: string;
  end_date_local?: string;
  type?: string;
  description?: string;
}

export type CheckDataPlan = { action: 'create event'; event: CheckEvent };

export type CheckDataRequest =
  | { dryRun: boolean; plan: CheckDataPlan }
  | { refused: string };

const OPTIONS = {
  name: { type: 'string' },
  date: { type: 'string' },
  time: { type: 'string' },
  type: { type: 'string' },
  description: { type: 'string' },
  priority: { type: 'string' },
  text: { type: 'string' },
  until: { type: 'string' },
} as const;

type Values = ReturnType<
  typeof parseArgs<{ options: typeof OPTIONS }>
>['values'];

class Refusal extends Error {}

export function isCheckData(item: { external_id?: string | null }): boolean {
  return item.external_id?.startsWith(CHECK_DATA_PREFIX) ?? false;
}

const DAY_FORMS =
  'Write YYYY-MM-DD, today, yesterday, tomorrow, or today+N or today-N for N days from today.';

function dayFrom(year: number, month: number, date: number): string {
  return toLocalDate(new Date(year, month, date));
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

  const written = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);

  if (
    written &&
    dayFrom(Number(written[1]), Number(written[2]) - 1, Number(written[3])) ===
      text
  ) {
    return text;
  }

  throw new Refusal(`${flag} "${text}" isn't a day. ${DAY_FORMS}`);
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

function requiredName(values: Values, kind: string): string {
  const blankAllowed = kind === 'note';

  if (
    values.name === undefined ||
    (!blankAllowed && values.name.trim() === '')
  ) {
    throw new Refusal('--name is required.');
  }

  return values.name;
}

function requiredDay(values: Values, today: Date): string {
  if (values.date === undefined) throw new Refusal('--date is required.');

  return dayInWindow('--date', values.date, today);
}

function lastNoteDay(values: Values, first: string, today: Date): string {
  const last = dayInWindow('--until', values.until ?? first, today);

  if (last < first) {
    throw new Refusal(`--until ${last} is before --date ${first}.`);
  }

  return last;
}

function startOf(day: string, time = '00:00'): string {
  return `${day}T${time}:00`;
}

function raceCategory(priority = 'A'): CheckEvent['category'] {
  const categories: Record<string, CheckEvent['category']> = {
    A: 'RACE_A',
    B: 'RACE_B',
    C: 'RACE_C',
  };

  return categories[priority.toUpperCase()];
}

function dayAfter(day: string): string {
  const [year, month, date] = day.split('-').map(Number);

  return toLocalDate(new Date(year, month - 1, date + 1));
}

function planEvent(
  kind: string,
  values: Values,
  today: Date,
  unique: string,
): CheckEvent {
  const day = requiredDay(values, today);
  const base = {
    external_id: `${CHECK_DATA_PREFIX}${kind}-${unique}`,
    name: requiredName(values, kind),
    start_date_local: startOf(day, values.time),
  };

  if (kind === 'note') {
    return {
      ...base,
      category: 'NOTE',
      ...(values.until === undefined
        ? {}
        : {
            end_date_local: startOf(dayAfter(lastNoteDay(values, day, today))),
          }),
      ...(values.text === undefined ? {} : { description: values.text }),
    };
  }

  return {
    ...base,
    category: kind === 'race' ? raceCategory(values.priority) : 'WORKOUT',
    type: values.type ?? 'Ride',
    ...(values.description === undefined
      ? {}
      : { description: values.description }),
  };
}

export function planCheckData(
  args: readonly string[],
  today: Date,
  unique: string,
): CheckDataRequest {
  try {
    const { values, positionals } = parseArgs({
      args: [...args],
      allowPositionals: true,
      options: OPTIONS,
    });
    const [, kind = ''] = positionals;

    return {
      dryRun: false,
      plan: {
        action: 'create event',
        event: planEvent(kind, values, today, unique),
      },
    };
  } catch (error) {
    if (error instanceof Refusal) return { refused: error.message };

    throw error;
  }
}
