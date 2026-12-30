import { entries, fromEntries } from '../../lib/typed.ts';
import {
  INTERVALS_CLEARS_A_WELLNESS_NUMBER_WITH,
  WELLNESS_FIELDS,
  type WellnessField,
} from './checkData.ts';
import * as v from 'valibot';

export const wellnessJournalSchema = v.record(
  v.string(),
  v.record(v.picklist(WELLNESS_FIELDS), v.nullable(v.number())),
);

export type WellnessJournal = v.InferOutput<typeof wellnessJournalSchema>;

export interface WellnessRestoration {
  date: string;
  values: Partial<Record<WellnessField, number>>;
}

export function unjournaledFields(
  journal: WellnessJournal,
  date: string,
  fields: readonly WellnessField[],
): WellnessField[] {
  const day = journal[date] ?? {};

  return fields.filter(field => !Object.hasOwn(day, field));
}

const wellnessEntrySchema = v.record(v.string(), v.unknown());

function valueIn(entry: unknown, field: WellnessField): number | null {
  const parsed = v.safeParse(wellnessEntrySchema, entry);
  const value = parsed.success ? parsed.output[field] : undefined;

  return typeof value === 'number' ? value : null;
}

export function journalOriginals(
  journal: WellnessJournal,
  date: string,
  entry: unknown,
  fields: readonly WellnessField[],
): WellnessJournal {
  return {
    ...journal,
    [date]: {
      ...journal[date],
      ...fromEntries(
        unjournaledFields(journal, date, fields).map(
          field => [field, valueIn(entry, field)] as const,
        ),
      ),
    },
  };
}

export function journalRestorations(
  journal: WellnessJournal,
): WellnessRestoration[] {
  return Object.entries(journal)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, day]) => ({
      date,
      values: fromEntries(
        entries(day).map(
          ([field, value]) =>
            [field, value ?? INTERVALS_CLEARS_A_WELLNESS_NUMBER_WITH] as const,
        ),
      ),
    }));
}

export function withoutRestoration(
  journal: WellnessJournal,
  restoration: WellnessRestoration,
): WellnessJournal {
  const left = entries(journal[restoration.date] ?? {}).filter(
    ([field]) => !Object.hasOwn(restoration.values, field),
  );
  const rest = Object.entries(journal).filter(
    ([date]) => date !== restoration.date,
  );

  return Object.fromEntries(
    left.length > 0 ? [...rest, [restoration.date, fromEntries(left)]] : rest,
  );
}
