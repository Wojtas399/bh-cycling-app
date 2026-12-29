import { SHARED_E2E_DIR, withMutex } from './deviceLockStore.ts';
import type { IntervalsCall } from './intervals.ts';
import type { WellnessField } from './support/checkData.ts';
import {
  type WellnessJournal,
  type WellnessRestoration,
  journalOriginals,
  journalRestorations,
  unjournaledFields,
  wellnessJournalSchema,
  withoutRestoration,
} from './support/wellnessJournal.ts';
import {
  existsSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import * as v from 'valibot';

const JOURNAL_FILE = join(SHARED_E2E_DIR, 'wellness-journal.json');

function readJournal(): WellnessJournal {
  if (!existsSync(JOURNAL_FILE)) return {};

  const parsed = v.safeParse(
    wellnessJournalSchema,
    JSON.parse(readFileSync(JOURNAL_FILE, 'utf8')),
  );

  if (!parsed.success) {
    throw new Error(
      `${JOURNAL_FILE} isn't a Wellness journal that check data wrote. Put its values back on the test athlete by hand, then delete it.`,
    );
  }

  return parsed.output;
}

function writeJournal(journal: WellnessJournal): void {
  if (Object.keys(journal).length === 0) {
    rmSync(JOURNAL_FILE, { force: true });

    return;
  }

  const pending = `${JOURNAL_FILE}.${process.pid}.pending`;

  writeFileSync(pending, `${JSON.stringify(journal, null, 2)}\n`);
  renameSync(pending, JOURNAL_FILE);
}

function updateJournal(
  change: (journal: WellnessJournal) => WellnessJournal,
): void {
  withMutex(() => writeJournal(change(readJournal())));
}

export async function journalWellnessBeforeChange(
  call: IntervalsCall,
  wellnessPath: string,
  date: string,
  fields: readonly WellnessField[],
): Promise<void> {
  if (unjournaledFields(readJournal(), date, fields).length === 0) return;

  const entry = await call('GET', `${wellnessPath}/${date}`);

  updateJournal(journal => journalOriginals(journal, date, entry, fields));
}

export async function restoreJournaledWellness(
  call: IntervalsCall,
  wellnessPath: string,
): Promise<WellnessRestoration[]> {
  const restorations = journalRestorations(readJournal());

  for (const restoration of restorations) {
    await call(
      'PUT',
      `${wellnessPath}/${restoration.date}`,
      restoration.values,
    );
    updateJournal(journal => withoutRestoration(journal, restoration));
  }

  return restorations;
}
