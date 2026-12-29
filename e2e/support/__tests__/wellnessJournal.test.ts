import {
  journalOriginals,
  journalRestorations,
  unjournaledFields,
  withoutRestoration,
} from '../wellnessJournal';

describe('the Wellness journal', () => {
  it('records the value each field had before check data first changes it on a day, and null for a field with none', () => {
    const journal = journalOriginals(
      {},
      '2026-12-28',
      { id: '2026-12-28', hrvSDNN: 41.5, weight: null, ctl: 60 },
      ['hrvSDNN', 'weight', 'restingHR'],
    );

    expect(journal).toEqual({
      '2026-12-28': { hrvSDNN: 41.5, weight: null, restingHR: null },
    });
  });

  it('keeps the first value it recorded when check data changes the field again', () => {
    const first = journalOriginals({}, '2026-12-27', { weight: 71.3 }, [
      'weight',
    ]);

    expect(unjournaledFields(first, '2026-12-27', ['weight', 'hrv'])).toEqual([
      'hrv',
    ]);
    expect(
      journalOriginals(first, '2026-12-27', { weight: 120.5, hrv: 58 }, [
        'weight',
        'hrv',
      ]),
    ).toEqual({ '2026-12-27': { weight: 71.3, hrv: 58 } });
  });

  it('restores each journaled day, clearing a field that had no value as Intervals.icu does with -1', () => {
    const journal = {
      '2026-12-28': { hrvSDNN: null },
      '2026-12-27': { weight: 71.3, sleepSecs: 27_000 },
    };

    expect(journalRestorations(journal)).toEqual([
      { date: '2026-12-27', values: { weight: 71.3, sleepSecs: 27_000 } },
      { date: '2026-12-28', values: { hrvSDNN: -1 } },
    ]);
  });

  it('drops a day once it is restored, so restoring again writes nothing', () => {
    const journal = {
      '2026-12-28': { hrvSDNN: null },
      '2026-12-27': { weight: 71.3 },
    };
    const [first] = journalRestorations(journal);
    const rest = withoutRestoration(journal, first);

    expect(rest).toEqual({ '2026-12-28': { hrvSDNN: null } });
    expect(
      journalRestorations(
        withoutRestoration(rest, journalRestorations(rest)[0]),
      ),
    ).toEqual([]);
  });

  it('keeps a field journaled after the restoration was planned', () => {
    const planned = journalRestorations({ '2026-12-27': { weight: 71.3 } })[0];
    const journal = { '2026-12-27': { weight: 71.3, hrv: 58 } };

    expect(withoutRestoration(journal, planned)).toEqual({
      '2026-12-27': { hrv: 58 },
    });
  });
});
