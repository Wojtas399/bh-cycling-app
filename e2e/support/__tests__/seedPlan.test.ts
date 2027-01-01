import pl from '../../../i18n/locales/pl';
import { isGarminDeviceName } from '../../../lib/garminAttribution';
import { fillWellnessDays } from '../../../lib/garminWellness';
import { fromLocalDateString, toLocalDateString } from '../../../lib/localDate';
import {
  formatWeight,
  isEnterableWeight,
  parseEnteredWeight,
  weightEntryPlaceholder,
  weightEntryPrefill,
} from '../../../lib/weight';
import { toWellnessRows } from '../../../lib/wellness';
import {
  type WellnessReadoutWords,
  formatWellnessSection,
  toWellnessDay,
  toWellnessDays,
  wellnessSections,
} from '../../../lib/wellnessDetails';
import { firstSentence } from '../locators';
import { planSeed, rideTcx } from '../seedPlan';

jest.mock('e2e', () => ({}));

describe('planSeed', () => {
  it('plans E2E Sweet Spot today and E2E Endurance on the 15th of next month', () => {
    const { events } = planSeed(new Date(2026, 10, 8, 14, 30));

    expect(events.sweetSpot).toMatchObject({
      external_id: 'e2e-today',
      name: 'E2E Sweet Spot',
      date: '2026-11-08',
      type: 'Ride',
    });
    expect(events.endurance).toMatchObject({
      external_id: 'e2e-next-month',
      name: 'E2E Endurance',
      date: '2026-12-15',
      type: 'Ride',
    });
  });

  it.each([
    ['mid-month', new Date(2026, 10, 8, 14, 30), '2026-11-09'],
    ['the last day of a 31-day month', new Date(2027, 0, 31), '2027-02-01'],
    ['the last day of February', new Date(2027, 1, 28), '2027-03-01'],
    ['31 December', new Date(2026, 11, 31), '2027-01-01'],
  ])('on %s, dates E2E Goal Race tomorrow', (_, today, raceDate) => {
    expect(planSeed(today).events.race.date).toBe(raceDate);
  });

  it('plans each event as the kind the e2e tests open, E2E Briefing for today, and gives each event the local midnight of its date as a Date, so a test needs no date parsing', () => {
    const { events } = planSeed(new Date(2026, 11, 31, 23, 59));

    expect(events).toMatchObject({
      sweetSpot: {
        category: 'WORKOUT',
        type: 'Ride',
        day: new Date(2026, 11, 31),
      },
      endurance: {
        category: 'WORKOUT',
        type: 'Ride',
        day: new Date(2027, 0, 15),
      },
      race: { category: 'RACE_A', type: 'Run' },
      note: {
        category: 'NOTE',
        date: '2026-12-31',
        description: expect.stringMatching(/\S/),
      },
    });

    for (const event of Object.values(events)) {
      expect(event.day).toEqual(fromLocalDateString(event.date));
    }
  });

  it.each([
    [
      'the last day of a 31-day month',
      new Date(2027, 0, 31),
      '2027-01-31',
      '2027-02-15',
    ],
    [
      'the last day of February',
      new Date(2027, 1, 28),
      '2027-02-28',
      '2027-03-15',
    ],
    ['31 December', new Date(2026, 11, 31), '2026-12-31', '2027-01-15'],
    ['the 15th', new Date(2026, 10, 15), '2026-11-15', '2026-12-15'],
  ])(
    'on %s, dates today and the 15th of next month',
    (_, today, sweetSpotDate, enduranceDate) => {
      const { events } = planSeed(today);

      expect(events.sweetSpot.date).toBe(sweetSpotDate);
      expect(events.endurance.date).toBe(enduranceDate);
    },
  );

  it.each([
    ['mid-month', new Date(2026, 10, 8), '2026-10-01', '2027-01-31'],
    ['in January', new Date(2027, 0, 31), '2026-12-01', '2027-03-31'],
    ['in December', new Date(2026, 11, 31), '2026-11-01', '2027-02-28'],
    [
      'ahead of a leap-year February',
      new Date(2027, 11, 1),
      '2027-11-01',
      '2028-02-29',
    ],
  ])(
    '%s, deletes from the start of last month to the end of the month after next',
    (_, today, oldest, newest) => {
      expect(planSeed(today).deleteWindow).toEqual({ oldest, newest });
    },
  );

  it('plans every Workout inside the delete window, so a second run replaces it', () => {
    for (const today of [new Date(2026, 10, 8), new Date(2026, 11, 31)]) {
      const { events, deleteWindow } = planSeed(today);

      for (const workout of Object.values(events)) {
        expect(workout.date >= deleteWindow.oldest).toBe(true);
        expect(workout.date <= deleteWindow.newest).toBe(true);
      }
    }
  });

  describe('descriptions', () => {
    const WORKOUT_SYNTAX_MINUTES_AT_FTP_PERCENT_STEP = /^- \d+m \d+(-\d+)?%$/;
    const WORKOUT_SYNTAX_MINUTES_IN_HEART_RATE_ZONE_STEP = /^- \d+m Z\d HR$/;
    const stepLines = (description: string) =>
      description.split('\n').filter(line => line.startsWith('-'));
    const steps = (description: string) =>
      stepLines(description).filter(line =>
        WORKOUT_SYNTAX_MINUTES_AT_FTP_PERCENT_STEP.test(line),
      );
    const minutes = (lines: string[]) =>
      lines.reduce((sum, line) => sum + Number(/^- (\d+)m/.exec(line)?.[1]), 0);
    const plan = planSeed(new Date(2026, 10, 8));
    const { sweetSpot, endurance } = plan.events;
    const threshold = plan.completedWorkout.workout;

    it.each(Object.entries({ sweetSpot, endurance, threshold }))(
      '%s is written in Intervals.icu workout syntax',
      (_, workout) => {
        for (const line of stepLines(workout.description)) {
          expect(
            WORKOUT_SYNTAX_MINUTES_AT_FTP_PERCENT_STEP.test(line) ||
              WORKOUT_SYNTAX_MINUTES_IN_HEART_RATE_ZONE_STEP.test(line),
          ).toBe(true);
        }

        expect(steps(workout.description).length).toBeGreaterThan(0);
      },
    );

    it('gives E2E Sweet Spot at least three steps, so Workout Details draws a Workout Profile', () => {
      expect(steps(sweetSpot.description).length).toBeGreaterThanOrEqual(3);
    });

    it('gives E2E Threshold at least three steps at %FTP, so Workout Details shows its Compliance in the profile card', () => {
      expect(steps(threshold.description).length).toBeGreaterThanOrEqual(3);
      expect(steps(threshold.description)).toEqual(
        stepLines(threshold.description),
      );
    });

    it('puts a 10 min heart-rate step between the warm-up and the sweet spot, so the Planned strip has a gap at 10:00–20:00', () => {
      expect(stepLines(sweetSpot.description)).toEqual([
        '- 10m 50-65%',
        '- 10m Z2 HR',
        '- 30m 88-93%',
        '- 10m 50%',
      ]);
    });

    it('plans E2E Sweet Spot for 60 min with 50 min at %FTP, so it keeps its Workout Profile', () => {
      expect(minutes(stepLines(sweetSpot.description))).toBe(60);
      expect(minutes(steps(sweetSpot.description))).toBe(50);
    });
  });

  describe('isSeedOwned', () => {
    const { isSeedOwned } = planSeed(new Date(2026, 10, 8));

    it.each(['e2e-today', 'e2e-next-month', 'e2e-check'])(
      'owns an event with external_id %s',
      externalId => {
        expect(isSeedOwned({ external_id: externalId })).toBe(true);
      },
    );

    it.each(['zwift-123', 'trainingpeaks-e2e-1', 'E2E-today', 'e2e', ''])(
      'leaves an event with external_id %j alone',
      externalId => {
        expect(isSeedOwned({ external_id: externalId })).toBe(false);
      },
    );

    it('leaves an event without an external_id alone', () => {
      expect(isSeedOwned({})).toBe(false);
      expect(isSeedOwned({ external_id: null })).toBe(false);
    });

    it('owns every Workout it plans, each under its own external_id, so none overwrites another', () => {
      const plan = planSeed(new Date(2026, 10, 8));
      const planned = [
        ...Object.values(plan.events),
        plan.completedWorkout.workout,
      ];

      for (const workout of planned) {
        expect(isSeedOwned(workout)).toBe(true);
      }

      expect(new Set(planned.map(({ external_id }) => external_id)).size).toBe(
        planned.length,
      );
    });
  });
});

function trackpoints(
  tcx: string,
): { time: string; watts: number; heartRate: number }[] {
  return [...tcx.matchAll(/<Trackpoint>([\s\S]*?)<\/Trackpoint>/g)].map(
    ([, body]) => ({
      time: /<Time>(.*?)<\/Time>/.exec(body)?.[1] ?? '',
      watts: Number(/<ns3:Watts>(.*?)<\/ns3:Watts>/.exec(body)?.[1]),
      heartRate: Number(
        /<HeartRateBpm><Value>(.*?)<\/Value><\/HeartRateBpm>/.exec(body)?.[1],
      ),
    }),
  );
}

describe('rideTcx', () => {
  const start = new Date(Date.UTC(2026, 10, 8, 11, 0, 0));

  it('writes a ride with a power and heart-rate sample every second, effort after effort', () => {
    const points = trackpoints(
      rideTcx(start, [
        { seconds: 2, watts: 120, heartRate: 110 },
        { seconds: 3, watts: 250, heartRate: 150 },
      ]),
    );

    expect(points).toEqual([
      { time: '2026-11-08T11:00:00.000Z', watts: 120, heartRate: 110 },
      { time: '2026-11-08T11:00:01.000Z', watts: 120, heartRate: 110 },
      { time: '2026-11-08T11:00:02.000Z', watts: 250, heartRate: 150 },
      { time: '2026-11-08T11:00:03.000Z', watts: 250, heartRate: 150 },
      { time: '2026-11-08T11:00:04.000Z', watts: 250, heartRate: 150 },
    ]);
  });

  it('is a TCX bike ride starting at `start`, so Intervals.icu reads it as a Ride', () => {
    const tcx = rideTcx(start, [{ seconds: 60, watts: 200, heartRate: 140 }]);

    expect(tcx).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>/);
    expect(tcx).toContain(
      'xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"',
    );
    expect(tcx).toContain('<Activity Sport="Biking">');
    expect(tcx).toContain('<Id>2026-11-08T11:00:00.000Z</Id>');
    expect(tcx).toContain('<Lap StartTime="2026-11-08T11:00:00.000Z">');
    expect(tcx).toContain('<TotalTimeSeconds>60</TotalTimeSeconds>');
  });
});

describe('planSeed weight', () => {
  it.each([
    ['just after midnight', new Date(2026, 10, 8, 0, 1)],
    ['just before midnight', new Date(2026, 10, 8, 23, 59)],
  ])(
    'plans the Weight in the Wellness Entry of yesterday, %s, so every run that day writes the same Weight and leaves today free to enter',
    (_, today) => {
      expect(planSeed(today).weight).toMatchObject({
        date: '2026-11-07',
        day: new Date(2026, 10, 7),
      });
    },
  );

  it.each([
    ['the first day of a month', new Date(2027, 2, 1), '2027-02-28'],
    ['1 January', new Date(2027, 0, 1), '2026-12-31'],
  ])('on %s, plans the Weight for the day before', (_, today, date) => {
    expect(planSeed(today).weight.date).toBe(date);
  });

  it('is shown as the app formats Weight, so the e2e test finds it on the Waga card', () => {
    const { kilograms, shown } = planSeed(new Date(2026, 10, 8)).weight;

    expect(formatWeight(kilograms)).toBe(shown);
  });

  it('is the Weight entry placeholder while today has no measurement, so the e2e test finds the field by it', () => {
    const today = new Date(2026, 10, 8);
    const { weight, weightEntry } = planSeed(today);

    expect(
      weightEntryPlaceholder(
        [{ date: weight.date, kilograms: weight.kilograms }],
        weightEntry.date,
      ),
    ).toBe(weight.inField);
  });
});

describe('planSeed weightEntry', () => {
  const { weight, weightEntry } = planSeed(new Date(2026, 10, 8, 14, 30));
  const { added, changed } = weightEntry;
  const kilogramsOf = (entered: { typed: string }) =>
    parseEnteredWeight(entered.typed) ?? Number.NaN;

  it('enters on today, the day the Weight entry sheet opens on, apart from the seeded Weight', () => {
    expect(weightEntry.date).toBe('2026-11-08');
    expect(weightEntry.date).not.toBe(weight.date);
  });

  it.each(Object.entries({ added, changed }))(
    'types the %s Weight in digits alone, so any keyboard the field opens can type it',
    (_, entered) => {
      expect(entered.typed).toMatch(/^\d+$/);
    },
  );

  it.each(Object.entries({ added, changed }))(
    'types a %s Weight the app accepts',
    (_, entered) => {
      expect(isEnterableWeight(kilogramsOf(entered))).toBe(true);
    },
  );

  it.each(Object.entries({ added, changed }))(
    'shows the %s Weight as the app formats it, on the Waga card and in the field',
    (_, entered) => {
      const kilograms = kilogramsOf(entered);

      expect(formatWeight(kilograms)).toBe(entered.shown);
      expect(
        weightEntryPrefill(
          [{ date: weightEntry.date, kilograms }],
          weightEntry.date,
        ),
      ).toBe(entered.inField);
    },
  );

  it('adds and then changes to Weights apart from the seeded one, so the Waga card changes at every step', () => {
    const shown = [weight.shown, added.shown, changed.shown];

    expect(new Set(shown).size).toBe(shown.length);
  });

  it('makes the added Weight the placeholder once it is saved, so the e2e test finds the field by it to change it', () => {
    expect(
      weightEntryPlaceholder(
        [
          { date: weight.date, kilograms: weight.kilograms },
          { date: weightEntry.date, kilograms: kilogramsOf(added) },
        ],
        weightEntry.date,
      ),
    ).toBe(added.inField);
  });
});

describe('planSeed ride', () => {
  const today = new Date(2026, 10, 8, 14, 30);
  const { ride, deleteWindow, isSeedOwned } = planSeed(today);

  it('plans E2E Ride today, owned by the seed', () => {
    expect(ride).toMatchObject({
      external_id: 'e2e-ride',
      name: 'E2E Ride',
      date: '2026-11-08',
      day: new Date(2026, 10, 8),
    });
    expect(isSeedOwned(ride)).toBe(true);
    expect(ride.date >= deleteWindow.oldest).toBe(true);
    expect(ride.date <= deleteWindow.newest).toBe(true);
  });

  it('records E2E Ride on a Garmin device, so it carries the Garmin Attribution', () => {
    expect(isGarminDeviceName(ride.deviceName)).toBe(true);
  });

  it('starts the ride at local noon, so it stays on today in any nearby time zone', () => {
    expect(trackpoints(ride.tcx)[0].time).toBe(
      new Date(2026, 10, 8, 12, 0, 0).toISOString(),
    );
  });

  it('rides a short ride through several zones, with power throughout', () => {
    const points = trackpoints(ride.tcx);
    const watts = new Set(points.map(point => point.watts));

    expect(points.length).toBeGreaterThanOrEqual(10 * 60);
    expect(points.length).toBeLessThanOrEqual(30 * 60);
    expect(watts.size).toBeGreaterThanOrEqual(3);
    expect(points.every(point => point.watts > 0)).toBe(true);
  });
});

describe('planSeed completedWorkout', () => {
  const today = new Date(2026, 10, 8, 14, 30);
  const { completedWorkout, deleteWindow, isSeedOwned } = planSeed(today);
  const { workout } = completedWorkout;

  it('plans E2E Threshold, a Ride Workout, today, owned by the seed', () => {
    expect(workout).toMatchObject({
      category: 'WORKOUT',
      external_id: 'e2e-threshold',
      name: 'E2E Threshold',
      date: '2026-11-08',
      day: new Date(2026, 10, 8),
      type: 'Ride',
    });
    expect(isSeedOwned(workout)).toBe(true);
    expect(workout.date >= deleteWindow.oldest).toBe(true);
    expect(workout.date <= deleteWindow.newest).toBe(true);
  });

  it('plans E2E Threshold Ride, the ride paired to it, today, owned by the seed', () => {
    const { ride } = completedWorkout;

    expect(ride).toMatchObject({
      external_id: 'e2e-threshold-ride',
      name: 'E2E Threshold Ride',
      date: '2026-11-08',
      day: new Date(2026, 10, 8),
    });
    expect(isSeedOwned(ride)).toBe(true);
    expect(ride.date >= deleteWindow.oldest).toBe(true);
    expect(ride.date <= deleteWindow.newest).toBe(true);
  });

  it('rides the 20 planned minutes of E2E Threshold with power throughout, so Intervals.icu has a Load to set against the plan', () => {
    const points = trackpoints(completedWorkout.ride.tcx);
    const plannedMinutes = [
      ...workout.description.matchAll(/^- (\d+)m /gm),
    ].reduce((sum, [, stepMinutes]) => sum + Number(stepMinutes), 0);

    expect(plannedMinutes).toBe(20);
    expect(points).toHaveLength(20 * 60);
    expect(points.every(point => point.watts > 0)).toBe(true);
  });

  it('ends before E2E Ride starts, so the two rides never overlap', () => {
    const thresholdPoints = trackpoints(completedWorkout.ride.tcx);
    const ridePoints = trackpoints(planSeed(today).ride.tcx);

    expect(new Date(thresholdPoints[0].time)).toEqual(new Date(2026, 10, 8, 9));
    expect(
      new Date(thresholdPoints[thresholdPoints.length - 1].time).getTime(),
    ).toBeLessThan(new Date(ridePoints[0].time).getTime());
  });

  it('names no device for E2E Threshold Ride, so the Garmin device shows on E2E Ride alone', () => {
    expect(completedWorkout.ride).not.toHaveProperty('deviceName');
  });

  it('names E2E Threshold apart from every other item a test finds by name', () => {
    const plan = planSeed(today);
    const names = [
      ...Object.values(plan.events),
      plan.ride,
      plan.completedWorkout.workout,
    ].map(item => item.name);

    for (const name of names) {
      expect(names.filter(other => other.includes(name))).toEqual([name]);
    }
  });
});

describe('planSeed wellness', () => {
  it.each([
    [
      'mid-month',
      new Date(2026, 10, 8, 14, 30),
      ['2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-07'],
    ],
    [
      'on the 2nd of January',
      new Date(2027, 0, 2, 0, 1),
      ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'],
    ],
  ])(
    '%s, plans five nights of Wellness on the days before today, oldest first',
    (_, today, dates) => {
      expect(planSeed(today).wellness.days.map(({ date }) => date)).toEqual(
        dates,
      );
    },
  );

  it('clears every field it seeds on today, so no Wellness Entry newer than the seeded nights is left on the athlete', () => {
    const { days, clearedToday } = planSeed(
      new Date(2026, 10, 8, 14, 30),
    ).wellness;

    expect(clearedToday.date).toBe('2026-11-08');
    expect(Object.keys(clearedToday.values)).toEqual(
      expect.arrayContaining(Object.keys(days[0].values)),
    );
    expect(new Set(Object.values(clearedToday.values))).toEqual(new Set([-1]));
  });

  it('clears every field the Home Wellness card reads on today, so the card says there is no data for today', () => {
    const { clearedToday } = planSeed(new Date(2026, 10, 8, 14, 30)).wellness;
    const everyCardFieldFilled = {
      readiness: 70,
      sleepSecs: 27_000,
      sleepScore: 80,
      hrv: 55,
      hrvSDNN: 44,
      restingHR: 48,
    };
    const clearedFields = Object.fromEntries(
      Object.keys(clearedToday.values).map(field => [field, null]),
    );

    expect(
      toWellnessRows(
        toWellnessDay(clearedToday.date, {
          ...everyCardFieldFilled,
          ...clearedFields,
        }),
      ),
    ).toEqual([]);
  });

  it.each([
    ['just after midnight', new Date(2026, 10, 8, 0, 1)],
    ['just before midnight', new Date(2026, 10, 8, 23, 59)],
  ])(
    'is how the Wellness screen opens each section, in card order, for the latest night, yesterday, %s',
    (_, today) => {
      const { days, latestSpoken } = planSeed(today).wellness;
      const sections = wellnessSections(
        toWellnessDays(
          days.map(({ date, values }) => ({ id: date, ...values })),
        ),
        '6w',
        toLocalDateString(today),
      );

      expect(Object.keys(latestSpoken)).toEqual(sections.map(({ key }) => key));

      for (const section of sections) {
        expect(
          formatWellnessSection(
            section,
            toLocalDateString(today),
            POLISH_READOUT_WORDS,
          ).accessibilityLabel,
        ).toMatch(firstSentence(latestSpoken[section.key]));
      }
    },
  );
});

describe('planSeed for the Garmin Connection', () => {
  const today = new Date(2026, 10, 8, 14, 30);

  it('connects Garmin at midnight a week ago and seeds Garmin Wellness for yesterday, never today', () => {
    const { garmin, wellness } = planSeed(today);

    expect(garmin.connectedAt).toEqual(new Date(2026, 10, 1));
    expect(garmin.wellness.date).toBe('2026-11-07');
    expect(garmin.wellness.date).not.toBe(wellness.clearedToday.date);
  });

  it("seeds Garmin Sleep and HRV unlike Intervals.icu's for the same night, so Intervals.icu winning shows", () => {
    const { garmin, wellness } = planSeed(today);
    const intervalsNight = wellness.days.find(
      ({ date }) => date === garmin.wellness.date,
    );

    expect(intervalsNight?.values.sleepSecs).not.toBe(
      garmin.wellness.values.sleepSeconds,
    );
    expect(intervalsNight?.values.hrv).not.toBe(
      garmin.wellness.values.hrvMilliseconds,
    );
  });

  it("clears that night's resting heart rate on Intervals.icu and seeds the same value in Garmin Wellness, so Garmin filling the gap shows", () => {
    const { garmin, wellness } = planSeed(today);
    const intervalsNight = wellness.days.find(
      ({ date }) => date === garmin.wellness.date,
    );

    expect(garmin.gapInIntervals).toEqual({
      date: garmin.wellness.date,
      values: { restingHR: -1 },
    });
    expect(garmin.wellness.values.restingHeartRateBpm).toBe(
      intervalsNight?.values.restingHR,
    );
  });

  it('keeps every section of the Wellness screen opening as the Wellness test expects, with the Garmin part seeded', () => {
    const { garmin, wellness } = planSeed(today);
    const intervalsDays = wellness.days.map(({ date, values }) =>
      date === garmin.gapInIntervals.date
        ? { id: date, ...values, restingHR: null }
        : { id: date, ...values },
    );
    const sections = wellnessSections(
      fillWellnessDays(toWellnessDays(intervalsDays), [
        { date: garmin.wellness.date, ...garmin.wellness.values },
      ]),
      '6w',
      toLocalDateString(today),
    );

    for (const section of sections) {
      expect(
        formatWellnessSection(
          section,
          toLocalDateString(today),
          POLISH_READOUT_WORDS,
        ).accessibilityLabel,
      ).toMatch(firstSentence(wellness.latestSpoken[section.key]));
    }
  });
});

function interpolated(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/{{(\w+)}}/g, (_, name: string) =>
    String(values[name]),
  );
}

const POLISH_READOUT_WORDS: WellnessReadoutWords = {
  dates: {
    today: pl.relativeDay.today,
    yesterday: pl.relativeDay.yesterday,
    monthsShort: pl.note.monthsShort,
  },
  spokenDuration: {
    hours: hours => interpolated(pl.wellnessDetails.spoken.hours, { hours }),
    minutes: minutes =>
      interpolated(pl.wellnessDetails.spoken.minutes, { minutes }),
  },
  sectionTitles: pl.wellnessDetails.sections,
  noData: pl.wellnessDetails.noData,
  spokenLatest: latest =>
    interpolated(pl.wellnessDetails.spoken.latest, latest),
  spokenAverage: average =>
    interpolated(pl.wellnessDetails.spoken.average, { average }),
};
