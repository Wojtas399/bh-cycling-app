import type { Kilograms } from '../intervalsApi';
import type { WeightMeasurement } from '../weight';
import { nearestWeightIndexAt, weightChartGeometry } from '../weightChart';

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

const Y_LABEL_GUTTER_PT = 28;
const PLOT_WIDTH_PT = 420;
const ROOM_FOR_TOP_LABEL_PT = 6;
const PLOT_HEIGHT_PT = 200;
const X_LABEL_STRIP_PT = 20;
const SIZE = {
  width: Y_LABEL_GUTTER_PT + PLOT_WIDTH_PT,
  height: ROOM_FOR_TOP_LABEL_PT + PLOT_HEIGHT_PT + X_LABEL_STRIP_PT,
};

const TWO_WEEKS_DOWN: WeightMeasurement[] = [
  { date: '2026-11-20', kilograms: 73.1 },
  { date: '2026-12-03', kilograms: 72.4 },
];

function geometryOf(
  measurements: WeightMeasurement[],
  average: Kilograms | null = null,
) {
  return weightChartGeometry(measurements, average, '6w', TODAY, SIZE, {
    monthsShort: MONTHS_SHORT,
  });
}

function tickLabels(measurements: WeightMeasurement[]) {
  return geometryOf(measurements).yTicks.map(({ label }) => label);
}

describe('weightChartGeometry', () => {
  it('fits the scale to the measurements with a margin, not from zero', () => {
    expect(tickLabels(TWO_WEEKS_DOWN)).toEqual(['74', '73', '72', '71']);
  });

  it('puts the top tick at the top of the plot and the bottom tick at its foot', () => {
    const { yTicks } = geometryOf(TWO_WEEKS_DOWN);

    expect(yTicks[0].y).toBe(ROOM_FOR_TOP_LABEL_PT);
    expect(yTicks[yTicks.length - 1].y).toBe(
      ROOM_FOR_TOP_LABEL_PT + PLOT_HEIGHT_PT,
    );
  });

  it('opens a scale around a single measurement in half kilograms', () => {
    expect(tickLabels([{ date: TODAY, kilograms: 72.4 }])).toEqual([
      '73',
      '72,5',
      '72',
      '71,5',
    ]);
  });

  it('widens the step for measurements far apart', () => {
    expect(
      tickLabels([
        { date: '2026-11-01', kilograms: 85 },
        { date: TODAY, kilograms: 70 },
      ]),
    ).toEqual(['90', '80', '70', '60']);
  });

  it('puts a dot on the day of each measurement and joins only those dots', () => {
    const { dots, line } = geometryOf(TWO_WEEKS_DOWN);

    expect(dots.map(({ x, y }) => ({ x, y }))).toEqual([
      { x: 245, y: 66 },
      { x: 375, y: 112.7 },
    ]);
    expect(line).toBe('M245 66L375 112.7');
  });

  it('tags each dot with the day of its measurement in the range', () => {
    const todayIndexInSixWeeks = 41;

    expect(geometryOf(TWO_WEEKS_DOWN).dots.map(dot => dot.dayIndex)).toEqual([
      todayIndexInSixWeeks - 17,
      todayIndexInSixWeeks - 4,
    ]);
  });

  it('puts the average on the scale of the measurements', () => {
    expect(geometryOf(TWO_WEEKS_DOWN, 72.8).averageY).toBe(86);
  });

  it('hides the tick label the average tag would cover', () => {
    expect(
      geometryOf(TWO_WEEKS_DOWN, 73.1).yTicks.map(({ label }) => label),
    ).toEqual(['74', null, '72', '71']);
  });

  it('keeps tick labels clear of the average tag', () => {
    expect(
      geometryOf(TWO_WEEKS_DOWN, 72.8).yTicks.map(({ label }) => label),
    ).toEqual(['74', '73', '72', '71']);
  });

  it('draws no average line without an average', () => {
    expect(geometryOf(TWO_WEEKS_DOWN).averageY).toBeNull();
  });

  it('draws dots at their largest when the days are wide', () => {
    expect(geometryOf(TWO_WEEKS_DOWN).dotRadius).toBe(3.5);
  });

  it('sizes dots to the day when a year narrows the days', () => {
    const twoAndAHalfPointsADay = {
      ...SIZE,
      width: Y_LABEL_GUTTER_PT + 365 * 2.5,
    };

    expect(
      weightChartGeometry(
        TWO_WEEKS_DOWN,
        null,
        '1y',
        TODAY,
        twoAndAHalfPointsADay,
        {
          monthsShort: MONTHS_SHORT,
        },
      ).dotRadius,
    ).toBe(2);
  });

  it('keeps dots visible when a year squeezes the days below a point', () => {
    expect(
      weightChartGeometry(TWO_WEEKS_DOWN, null, '1y', TODAY, SIZE, {
        monthsShort: MONTHS_SHORT,
      }).dotRadius,
    ).toBe(1.5);
  });
});

describe('nearestWeightIndexAt', () => {
  const DOT_XS = [10, 50, 200];

  it.each([
    [20, 0],
    [40, 1],
    [150, 2],
  ])('picks the measurement nearest to %s pt', (x, index) => {
    expect(nearestWeightIndexAt(x, DOT_XS)).toBe(index);
  });

  it('picks the first measurement left of it', () => {
    expect(nearestWeightIndexAt(-5, DOT_XS)).toBe(0);
  });

  it('picks the last measurement right of it', () => {
    expect(nearestWeightIndexAt(500, DOT_XS)).toBe(2);
  });

  it('picks no measurement on a chart without any', () => {
    expect(nearestWeightIndexAt(20, [])).toBeNull();
  });
});
