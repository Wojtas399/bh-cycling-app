import { toWellnessRows } from '../wellness';
import { wellnessDay } from '@/test-utils/wellness';

describe('toWellnessRows', () => {
  it("lists the metrics in the card's fixed order, each with its unit", () => {
    expect(
      toWellnessRows(
        wellnessDay({
          restingHeartRate: 48,
          hrvRmssd: 62,
          sleepScore: 81,
          sleepSeconds: 7 * 3600 + 25 * 60,
          readiness: 74,
        }),
      ),
    ).toEqual([
      { key: 'readiness', value: '74' },
      { key: 'sleep', value: '7h 25m' },
      { key: 'sleepScore', value: '81' },
      { key: 'hrv', value: '62 ms' },
      { key: 'restingHr', value: '48 bpm' },
    ]);
  });

  it('rounds as the only arithmetic on the values', () => {
    expect(
      toWellnessRows(wellnessDay({ readiness: 73.6, hrvRmssd: 61.4 })),
    ).toEqual([
      { key: 'readiness', value: '74' },
      { key: 'hrv', value: '61 ms' },
    ]);
  });

  it('leaves out a missing metric but shows a 0', () => {
    expect(toWellnessRows(wellnessDay({ readiness: 0 }))).toEqual([
      { key: 'readiness', value: '0' },
    ]);
  });

  it('shows SDNN only when rMSSD is missing', () => {
    expect(toWellnessRows(wellnessDay({ hrvSdnn: 45 }))).toEqual([
      { key: 'hrvSdnn', value: '45 ms' },
    ]);
  });

  it('never shows rMSSD and SDNN together', () => {
    expect(toWellnessRows(wellnessDay({ hrvRmssd: 62, hrvSdnn: 45 }))).toEqual([
      { key: 'hrv', value: '62 ms' },
    ]);
  });
});
