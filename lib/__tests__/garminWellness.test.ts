import { fillWellnessDays, takesAnyValueFromGarmin } from '../garminWellness';
import { garminWellnessDay, wellnessDay } from '@/test-utils/wellness';

describe('fillWellnessDays', () => {
  it("fills a day's missing Sleep, HRV and resting heart rate from Garmin Wellness", () => {
    expect(
      fillWellnessDays(
        [wellnessDay({ readiness: 70, sleepScore: 80 })],
        [
          garminWellnessDay({
            sleepSeconds: 26_400,
            hrvMilliseconds: 61,
            restingHeartRateBpm: 47,
          }),
        ],
      ),
    ).toEqual([
      wellnessDay({
        readiness: 70,
        sleepScore: 80,
        sleepSeconds: 26_400,
        hrvRmssd: 61,
        restingHeartRate: 47,
      }),
    ]);
  });

  it("keeps every Intervals.icu value over Garmin's for the same day", () => {
    const fromIntervals = wellnessDay({
      sleepSeconds: 27_000,
      hrvRmssd: 58,
      restingHeartRate: 48,
    });

    expect(
      fillWellnessDays(
        [fromIntervals],
        [
          garminWellnessDay({
            sleepSeconds: 25_200,
            hrvMilliseconds: 64,
            restingHeartRateBpm: 45,
          }),
        ],
      ),
    ).toEqual([fromIntervals]);
  });

  it('keeps a 0 from Intervals.icu as its value', () => {
    expect(
      fillWellnessDays(
        [wellnessDay({ sleepSeconds: 0 })],
        [garminWellnessDay({ sleepSeconds: 25_200 })],
      ),
    ).toEqual([
      wellnessDay({ sleepSeconds: 0, hrvRmssd: 61, restingHeartRate: 47 }),
    ]);
  });

  it('fills each value on its own, so one day mixes both', () => {
    expect(
      fillWellnessDays(
        [wellnessDay({ sleepSeconds: 27_000 })],
        [
          garminWellnessDay({
            sleepSeconds: 25_200,
            hrvMilliseconds: 64,
            restingHeartRateBpm: 45,
          }),
        ],
      ),
    ).toEqual([
      wellnessDay({
        sleepSeconds: 27_000,
        hrvRmssd: 64,
        restingHeartRate: 45,
      }),
    ]);
  });

  it('leaves empty a value neither has', () => {
    expect(
      fillWellnessDays(
        [wellnessDay()],
        [{ date: '2026-12-26', restingHeartRateBpm: 45 }],
      ),
    ).toEqual([wellnessDay({ restingHeartRate: 45 })]);
  });

  it('leaves the days as they are without Garmin Wellness', () => {
    const days = [
      wellnessDay({ date: '2026-12-25', sleepSeconds: 27_000 }),
      wellnessDay({ date: '2026-12-26' }),
    ];

    expect(fillWellnessDays(days, [])).toEqual(days);
  });

  it('fills only the day Garmin Wellness belongs to', () => {
    expect(
      fillWellnessDays(
        [
          wellnessDay({ date: '2026-12-25' }),
          wellnessDay({ date: '2026-12-26' }),
        ],
        [garminWellnessDay({ date: '2026-12-26' })],
      ),
    ).toEqual([
      wellnessDay({ date: '2026-12-25' }),
      wellnessDay({
        date: '2026-12-26',
        sleepSeconds: 26_400,
        hrvRmssd: 61,
        restingHeartRate: 47,
      }),
    ]);
  });

  it("counts an SDNN from Intervals.icu as the day's HRV, so Garmin adds no second HRV beside it", () => {
    expect(
      fillWellnessDays(
        [wellnessDay({ hrvSdnn: 44 })],
        [garminWellnessDay({ hrvMilliseconds: 61 })],
      ),
    ).toEqual([
      wellnessDay({
        hrvSdnn: 44,
        sleepSeconds: 26_400,
        restingHeartRate: 47,
      }),
    ]);
  });

  it('adds a day only Garmin Wellness has, in date order, with the values only Intervals.icu gives left empty', () => {
    expect(
      fillWellnessDays(
        [
          wellnessDay({ date: '2026-12-24', readiness: 70 }),
          wellnessDay({ date: '2026-12-26', readiness: 72 }),
        ],
        [garminWellnessDay({ date: '2026-12-25' })],
      ),
    ).toEqual([
      wellnessDay({ date: '2026-12-24', readiness: 70 }),
      wellnessDay({
        date: '2026-12-25',
        sleepSeconds: 26_400,
        hrvRmssd: 61,
        restingHeartRate: 47,
      }),
      wellnessDay({ date: '2026-12-26', readiness: 72 }),
    ]);
  });
});

describe('takesAnyValueFromGarmin', () => {
  it('is true when Garmin Wellness fills a value Intervals.icu lacks', () => {
    expect(
      takesAnyValueFromGarmin(
        [wellnessDay({ sleepSeconds: 27_000, hrvRmssd: 58 })],
        [garminWellnessDay({ sleepSeconds: 25_200, hrvMilliseconds: 64 })],
      ),
    ).toBe(true);
  });

  it('is true for a day only Garmin Wellness has', () => {
    expect(takesAnyValueFromGarmin([], [garminWellnessDay()])).toBe(true);
  });

  it('is false when Intervals.icu has every value Garmin Wellness has', () => {
    expect(
      takesAnyValueFromGarmin(
        [wellnessDay({ sleepSeconds: 27_000, hrvSdnn: 44 })],
        [{ date: '2026-12-26', sleepSeconds: 25_200, hrvMilliseconds: 64 }],
      ),
    ).toBe(false);
  });

  it('is false without Garmin Wellness', () => {
    expect(takesAnyValueFromGarmin([wellnessDay()], [])).toBe(false);
  });
});
