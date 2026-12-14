import type { Seconds } from '../intervalsApi';
import {
  type WellnessLineSectionKey,
  sleepBarChartGeometry,
  wellnessLineChartGeometry,
} from '../wellnessChart';
import type { WellnessValue } from '../wellnessDetails';

const TODAY = '2026-12-07';

const MONTHS_SHORT = [
  'sty',
  'lut',
  'mar',
  'kwi',
  'maj',
  'cze',
  'lip',
  'sie',
  'wrz',
  'paź',
  'lis',
  'gru',
];

const HOUR: Seconds = 3600;

const Y_LABEL_GUTTER_PT = 28;
const PLOT_WIDTH_PT = 420;
const ROOM_FOR_TOP_LABEL_PT = 6;
const PLOT_HEIGHT_PT = 200;
const X_LABEL_STRIP_PT = 20;
const SIZE = {
  width: Y_LABEL_GUTTER_PT + PLOT_WIDTH_PT,
  height: ROOM_FOR_TOP_LABEL_PT + PLOT_HEIGHT_PT + X_LABEL_STRIP_PT,
};

const EIGHT_THEN_SEVEN_HOURS: WellnessValue[] = [
  { date: '2026-11-20', value: 8 * HOUR },
  { date: '2026-12-03', value: 7 * HOUR },
];

function geometryOf(
  nights: WellnessValue[],
  average: Seconds | null = null,
  range: '6w' | '1y' = '6w',
) {
  return sleepBarChartGeometry(nights, average, range, TODAY, SIZE, {
    monthsShort: MONTHS_SHORT,
  });
}

function tickLabels(nights: WellnessValue[], average: Seconds | null = null) {
  return geometryOf(nights, average).yTicks.map(({ label }) => label);
}

describe('sleepBarChartGeometry', () => {
  it('scales the hours from zero up to a whole step over the longest night', () => {
    expect(tickLabels(EIGHT_THEN_SEVEN_HOURS)).toEqual([
      '8h',
      '6h',
      '4h',
      '2h',
      '0h',
    ]);
  });

  it('puts the top tick at the top of the plot and zero at its foot', () => {
    expect(geometryOf(EIGHT_THEN_SEVEN_HOURS).yTicks.map(({ y }) => y)).toEqual(
      [6, 56, 106, 156, 206],
    );
  });

  it('widens the step for a long night, so the scale keeps at most four steps', () => {
    expect(tickLabels([{ date: TODAY, value: 10 * HOUR }])).toEqual([
      '12h',
      '9h',
      '6h',
      '3h',
      '0h',
    ]);
  });

  it('stands one bar on each night’s day, from zero up to its Sleep', () => {
    expect(geometryOf(EIGHT_THEN_SEVEN_HOURS).bars).toEqual([
      { x: 242, y: 6, width: 6, height: 200 },
      { x: 372, y: 31, width: 6, height: 175 },
    ]);
  });

  it('keeps a bar a point wide when a year narrows the days', () => {
    const [bar] = geometryOf(EIGHT_THEN_SEVEN_HOURS, null, '1y').bars;

    expect(bar.width).toBe(1);
  });

  it('gives every day of the range its own slot, so charts of one range line up', () => {
    expect(geometryOf(EIGHT_THEN_SEVEN_HOURS).slotWidth).toBe(10);
  });

  it('puts the average on the scale of the bars', () => {
    expect(geometryOf(EIGHT_THEN_SEVEN_HOURS, 7.5 * HOUR).averageY).toBe(18.5);
  });

  it('draws no average line without an average', () => {
    expect(geometryOf(EIGHT_THEN_SEVEN_HOURS).averageY).toBeNull();
  });

  it('hides the tick label the average tag would cover', () => {
    expect(tickLabels(EIGHT_THEN_SEVEN_HOURS, 7.9 * HOUR)).toEqual([
      null,
      '6h',
      '4h',
      '2h',
      '0h',
    ]);
  });

  it('labels the Mondays of 6 weeks along the bottom', () => {
    expect(
      geometryOf(EIGHT_THEN_SEVEN_HOURS).xTicks.map(({ label }) => label),
    ).toEqual(['2.11', '9.11', '16.11', '23.11', '30.11', '7.12']);
  });
});

const HRV_WITH_A_GAP: WellnessValue[] = [
  { date: '2026-11-29', value: 50 },
  { date: '2026-11-30', value: 60 },
  { date: '2026-12-02', value: 55 },
  { date: '2026-12-03', value: 50 },
];

function lineGeometryOf(
  key: WellnessLineSectionKey,
  days: WellnessValue[],
  average: number | null = null,
  range: '6w' | '1y' = '6w',
) {
  return wellnessLineChartGeometry(key, days, average, range, TODAY, SIZE, {
    monthsShort: MONTHS_SHORT,
  });
}

describe('wellnessLineChartGeometry', () => {
  it('puts a dot on each day’s slot, at its value on the scale', () => {
    expect(lineGeometryOf('hrv', HRV_WITH_A_GAP).dots).toEqual([
      { x: 335, y: 156 },
      { x: 345, y: 56 },
      { x: 365, y: 106 },
      { x: 375, y: 156 },
    ]);
  });

  it('fits the scale around the values, in whole steps, at most four', () => {
    expect(
      lineGeometryOf('hrv', HRV_WITH_A_GAP).yTicks.map(({ label }) => label),
    ).toEqual(['65', '60', '55', '50', '45']);
  });

  it('puts the top tick at the top of the plot and the bottom one at its foot', () => {
    expect(
      lineGeometryOf('hrv', HRV_WITH_A_GAP).yTicks.map(({ y }) => y),
    ).toEqual([6, 56, 106, 156, 206]);
  });

  it.each<WellnessLineSectionKey>(['readiness', 'sleepScore'])(
    'never scales %s above its top score of 100',
    key => {
      expect(
        lineGeometryOf(key, [
          { date: '2026-12-01', value: 40 },
          { date: '2026-12-02', value: 95 },
        ]).yTicks.map(({ label }) => label),
      ).toEqual(['100', '80', '60', '40', '20']);
    },
  );

  it('scales HRV above 100 when its values need the room', () => {
    expect(
      lineGeometryOf('hrv', [
        { date: '2026-12-01', value: 40 },
        { date: '2026-12-02', value: 95 },
      ]).yTicks.map(({ label }) => label),
    ).toEqual(['125', '100', '75', '50', '25']);
  });

  it('never scales below zero', () => {
    expect(
      lineGeometryOf('readiness', [
        { date: '2026-12-01', value: 1 },
        { date: '2026-12-02', value: 10 },
      ]).yTicks.map(({ label }) => label),
    ).toEqual(['15', '10', '5', '0']);
  });

  it('puts the average on the scale of the line', () => {
    expect(lineGeometryOf('hrv', HRV_WITH_A_GAP, 55).averageY).toBe(106);
  });

  it('draws no average line without an average', () => {
    expect(lineGeometryOf('hrv', HRV_WITH_A_GAP).averageY).toBeNull();
  });

  it('hides the tick label the average tag would cover', () => {
    expect(
      lineGeometryOf('hrv', HRV_WITH_A_GAP, 59).yTicks.map(
        ({ label }) => label,
      ),
    ).toEqual(['65', null, '55', '50', '45']);
  });

  it('shrinks the dots to fit a year of days', () => {
    expect(lineGeometryOf('hrv', HRV_WITH_A_GAP).dotRadius).toBe(3.5);
    expect(lineGeometryOf('hrv', HRV_WITH_A_GAP, null, '1y').dotRadius).toBe(
      1.5,
    );
  });

  it('puts a day on the same slot as that day’s Sleep bar, so every chart of a range lines up', () => {
    const day = { date: '2026-12-03', value: 50 };
    const [bar] = geometryOf([{ ...day, value: 7 * HOUR }]).bars;
    const line = lineGeometryOf('restingHr', [day]);

    expect(line.slotWidth).toBe(geometryOf([]).slotWidth);
    expect(line.dots[0].x).toBe(bar.x + bar.width / 2);
    expect(line.xTicks).toEqual(geometryOf([]).xTicks);
  });

  it('joins only neighbouring days, and never across a day without a value', () => {
    expect(lineGeometryOf('hrv', HRV_WITH_A_GAP).line).toBe(
      'M335 156L345 56M365 106L375 156',
    );
  });
});
