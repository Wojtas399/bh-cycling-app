import type { FitnessRange } from '../fitness';
import { fitnessDayIndexAt } from '../fitnessChart';
import type { Seconds } from '../intervalsApi';
import {
  type RangeChartView,
  markOnDay,
  rangeDayAt,
  rangeDayIndex,
} from '../rangeChart';
import {
  type WellnessBar,
  type WellnessLineSectionKey,
  barOnDay,
  sleepBarChartGeometry,
  sleepWeekBarChartGeometry,
  wellnessChartGeometry,
  wellnessLineChartGeometry,
} from '../wellnessChart';
import type {
  WellnessSection,
  WellnessValue,
  WellnessWeek,
} from '../wellnessDetails';
import { separateRunsOfPoints } from '@/test-utils/svgPath';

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

const PLOT_TOP_Y = ROOM_FOR_TOP_LABEL_PT;
const PLOT_FOOT_Y = ROOM_FOR_TOP_LABEL_PT + PLOT_HEIGHT_PT;
const SIX_WEEKS_SLOT_WIDTH_PT = PLOT_WIDTH_PT / 42;

const EIGHT_THEN_SEVEN_HOURS: WellnessValue[] = [
  { date: '2026-11-20', value: 8 * HOUR },
  { date: '2026-12-03', value: 7 * HOUR },
];

function shapesOf(bars: readonly WellnessBar[]) {
  return bars.map(({ x, y, width, height, firstDayIndex, lastDayIndex }) => ({
    centre: x + width / 2,
    top: y,
    bottom: y + height,
    width,
    height,
    daysMiddle: (firstDayIndex + lastDayIndex + 1) / 2,
  }));
}

function yOfTick(ticks: { y: number; label: string | null }[], label: string) {
  const tick = ticks.find(candidate => candidate.label === label);

  if (!tick) throw new Error(`No tick labelled ${label}`);

  return tick.y;
}

function viewOf(range: FitnessRange, size = SIZE): RangeChartView {
  return { range, today: TODAY, size, labels: { monthsShort: MONTHS_SHORT } };
}

function geometryOf(
  nights: WellnessValue[],
  average: Seconds | null = null,
  range: '6w' | '1y' = '6w',
) {
  return sleepBarChartGeometry(nights, average, viewOf(range));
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
    const { yTicks } = geometryOf(EIGHT_THEN_SEVEN_HOURS);
    const gaps = yTicks.slice(1).map((tick, index) => tick.y - yTicks[index].y);

    expect(yTicks[0]).toEqual({ y: PLOT_TOP_Y, label: '8h' });
    expect(yTicks[yTicks.length - 1]).toEqual({ y: PLOT_FOOT_Y, label: '0h' });
    gaps.forEach(gap => expect(gap).toBeCloseTo(gaps[0]));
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
    const { bars, yTicks } = geometryOf(EIGHT_THEN_SEVEN_HOURS);
    const shapes = shapesOf(bars);
    const [eightHours, sevenHours] = shapes;

    expect(shapes).toHaveLength(2);
    shapes.forEach(shape => {
      expect(shape.centre).toBeCloseTo(
        shape.daysMiddle * SIX_WEEKS_SLOT_WIDTH_PT,
      );
      expect(shape.bottom).toBeCloseTo(yOfTick(yTicks, '0h'));
    });
    expect(eightHours.top).toBeCloseTo(yOfTick(yTicks, '8h'));
    expect(eightHours.height / sevenHours.height).toBeCloseTo(8 / 7);
  });

  it('tags each night’s bar with its own day as both its first and last day', () => {
    const todayIndexInSixWeeks = 41;

    expect(
      geometryOf(EIGHT_THEN_SEVEN_HOURS).bars.map(
        ({ firstDayIndex, lastDayIndex }) => [firstDayIndex, lastDayIndex],
      ),
    ).toEqual([
      [todayIndexInSixWeeks - 17, todayIndexInSixWeeks - 17],
      [todayIndexInSixWeeks - 4, todayIndexInSixWeeks - 4],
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
  return wellnessLineChartGeometry(key, days, average, viewOf(range));
}

describe('wellnessLineChartGeometry', () => {
  it('puts a dot on each day’s slot, at its value on the scale', () => {
    expect(
      lineGeometryOf('hrv', HRV_WITH_A_GAP).dots.map(({ x, y }) => ({ x, y })),
    ).toEqual([
      { x: 335, y: 156 },
      { x: 345, y: 56 },
      { x: 365, y: 106 },
      { x: 375, y: 156 },
    ]);
  });

  it('tags each dot with its day, and leaves a day without a value without one', () => {
    const todayIndexInSixWeeks = 41;

    expect(
      lineGeometryOf('hrv', HRV_WITH_A_GAP).dots.map(
        ({ dayIndex }) => dayIndex,
      ),
    ).toEqual([
      todayIndexInSixWeeks - 8,
      todayIndexInSixWeeks - 7,
      todayIndexInSixWeeks - 5,
      todayIndexInSixWeeks - 4,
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
    const { line, dots } = lineGeometryOf('hrv', HRV_WITH_A_GAP);
    const dayOfPoint = ({ x, y }: { x: number; y: number }) =>
      dots.find(dot => dot.x === x && dot.y === y)?.dayIndex;
    const todayIndexInSixWeeks = 41;

    expect(separateRunsOfPoints(line).map(run => run.map(dayOfPoint))).toEqual([
      [todayIndexInSixWeeks - 8, todayIndexInSixWeeks - 7],
      [todayIndexInSixWeeks - 5, todayIndexInSixWeeks - 4],
    ]);
  });
});

const TWO_DAYS_A_POINT_OVER_A_YEAR = {
  width: Y_LABEL_GUTTER_PT + 730,
  height: SIZE.height,
};
const TWO_POINTS_A_DAY_SLOT_WIDTH_PT = 2;

const TWO_WEEKS_WITH_A_GAP_THEN_TODAY: WellnessWeek[] = [
  { firstDay: '2026-11-16', lastDay: '2026-11-22', average: 8 * HOUR },
  { firstDay: '2026-11-30', lastDay: '2026-12-06', average: 6 * HOUR },
  { firstDay: TODAY, lastDay: TODAY, average: 7 * HOUR },
];

function weekGeometryOf(weeks: WellnessWeek[], average: Seconds | null = null) {
  return sleepWeekBarChartGeometry(
    weeks,
    average,
    viewOf('1y', TWO_DAYS_A_POINT_OVER_A_YEAR),
  );
}

describe('sleepWeekBarChartGeometry', () => {
  it('stands one bar across each week’s days, from zero up to its average, with none for a week without Sleep', () => {
    const { bars, yTicks } = weekGeometryOf(TWO_WEEKS_WITH_A_GAP_THEN_TODAY);
    const shapes = shapesOf(bars);
    const [eightHours, sixHours, sevenHoursToday] = shapes;

    expect(shapes).toHaveLength(3);
    shapes.forEach(shape => {
      expect(shape.centre).toBeCloseTo(
        shape.daysMiddle * TWO_POINTS_A_DAY_SLOT_WIDTH_PT,
      );
      expect(shape.bottom).toBeCloseTo(yOfTick(yTicks, '0h'));
    });
    expect(sixHours.width).toBeCloseTo(eightHours.width);
    expect(eightHours.width / sevenHoursToday.width).toBeCloseTo(7);
    expect(eightHours.top).toBeCloseTo(yOfTick(yTicks, '8h'));
    expect(sixHours.height / eightHours.height).toBeCloseTo(6 / 8);
    expect(sevenHoursToday.height / eightHours.height).toBeCloseTo(7 / 8);
  });

  it('tags each week’s bar with the first and last day of its week', () => {
    const todayIndexInAYear = 364;

    expect(
      weekGeometryOf(TWO_WEEKS_WITH_A_GAP_THEN_TODAY).bars.map(
        ({ firstDayIndex, lastDayIndex }) => [firstDayIndex, lastDayIndex],
      ),
    ).toEqual([
      [todayIndexInAYear - 21, todayIndexInAYear - 15],
      [todayIndexInAYear - 7, todayIndexInAYear - 1],
      [todayIndexInAYear, todayIndexInAYear],
    ]);
  });

  it('keeps every day of the year in its own slot, so the weeks line up with the other charts', () => {
    const weeks = weekGeometryOf(TWO_WEEKS_WITH_A_GAP_THEN_TODAY);
    const line = wellnessLineChartGeometry(
      'hrv',
      [],
      null,
      viewOf('1y', TWO_DAYS_A_POINT_OVER_A_YEAR),
    );

    expect(weeks.slotWidth).toBe(line.slotWidth);
    expect(weeks.xTicks).toEqual(line.xTicks);
  });

  it('puts the average on the scale of the weeks', () => {
    expect(
      weekGeometryOf(TWO_WEEKS_WITH_A_GAP_THEN_TODAY, 7 * HOUR).averageY,
    ).toBe(31);
  });
});

describe('the held day’s cursor', () => {
  it('stands on the held day’s dot', () => {
    const geometry = lineGeometryOf('hrv', HRV_WITH_A_GAP);

    expect(geometry.cursorXs[rangeDayIndex('2026-12-02', viewOf('6w'))]).toBe(
      geometry.dots[2].x,
    );
  });

  it('stands on the held night’s bar', () => {
    const geometry = geometryOf(EIGHT_THEN_SEVEN_HOURS);
    const [, bar] = geometry.bars;

    expect(geometry.cursorXs[rangeDayIndex('2026-12-03', viewOf('6w'))]).toBe(
      bar.x + bar.width / 2,
    );
  });

  it('stands on the held day’s week on 1 year, a week without Sleep included', () => {
    const geometry = weekGeometryOf(TWO_WEEKS_WITH_A_GAP_THEN_TODAY);
    const cursorOn = (day: string) =>
      geometry.cursorXs[rangeDayIndex(day, viewOf('1y'))];
    const [firstWeek, , today] = geometry.bars;

    expect(cursorOn('2026-11-16')).toBe(firstWeek.x + firstWeek.width / 2);
    expect(cursorOn('2026-11-22')).toBe(firstWeek.x + firstWeek.width / 2);
    expect(cursorOn('2026-11-25')).toBe(707);
    expect(cursorOn(TODAY)).toBe(today.x + today.width / 2);
  });
});

describe('the Held Day’s lit mark', () => {
  const sixWeeks = viewOf('6w');

  it('is the held night’s bar', () => {
    const { bars } = geometryOf(EIGHT_THEN_SEVEN_HOURS);

    expect(barOnDay(bars, rangeDayIndex('2026-12-03', sixWeeks))).toBe(bars[1]);
  });

  it('is the whole week’s bar on any day of the held week', () => {
    const { bars } = weekGeometryOf(TWO_WEEKS_WITH_A_GAP_THEN_TODAY);
    const aYear = viewOf('1y');

    expect(barOnDay(bars, rangeDayIndex('2026-11-16', aYear))).toBe(bars[0]);
    expect(barOnDay(bars, rangeDayIndex('2026-11-19', aYear))).toBe(bars[0]);
    expect(barOnDay(bars, rangeDayIndex('2026-11-22', aYear))).toBe(bars[0]);
  });

  it('is no bar on a night or week without Sleep', () => {
    expect(
      barOnDay(
        geometryOf(EIGHT_THEN_SEVEN_HOURS).bars,
        rangeDayIndex('2026-12-02', sixWeeks),
      ),
    ).toBeNull();
    expect(
      barOnDay(
        weekGeometryOf(TWO_WEEKS_WITH_A_GAP_THEN_TODAY).bars,
        rangeDayIndex('2026-11-25', viewOf('1y')),
      ),
    ).toBeNull();
  });

  it('is the held day’s dot', () => {
    const { dots } = lineGeometryOf('hrv', HRV_WITH_A_GAP);

    expect(markOnDay(dots, rangeDayIndex('2026-12-02', sixWeeks))).toBe(
      dots[2],
    );
  });

  it('is no dot on a day without a value', () => {
    expect(
      markOnDay(
        lineGeometryOf('hrv', HRV_WITH_A_GAP).dots,
        rangeDayIndex('2026-12-01', sixWeeks),
      ),
    ).toBeNull();
  });
});

describe('a touch on a chart', () => {
  it('holds the day under it, and the end day past either end of the plot', () => {
    const geometry = lineGeometryOf('hrv', HRV_WITH_A_GAP);
    const dayAt = (x: number) =>
      rangeDayAt(
        fitnessDayIndexAt(x, geometry.slotWidth, geometry.dayCount),
        viewOf('6w'),
      );

    expect(dayAt(-4)).toBe('2026-10-27');
    expect(dayAt(0)).toBe('2026-10-27');
    expect(dayAt(365)).toBe('2026-12-02');
    expect(dayAt(PLOT_WIDTH_PT + 10)).toBe(TODAY);
  });

  it('holds a day, not a week, on the Sleep weeks of 1 year', () => {
    const geometry = weekGeometryOf(TWO_WEEKS_WITH_A_GAP_THEN_TODAY);

    expect(
      rangeDayAt(
        fitnessDayIndexAt(707, geometry.slotWidth, geometry.dayCount),
        viewOf('1y'),
      ),
    ).toBe('2026-11-26');
  });
});

function sectionOf(
  section: { key: 'sleep'; weeks: WellnessWeek[] | null } | { key: 'hrv' },
  days: WellnessValue[],
): WellnessSection {
  const common = { days, latest: days[days.length - 1] ?? null, average: null };

  return section.key === 'sleep'
    ? { ...section, ...common }
    : { ...section, kind: 'rmssd', ...common };
}

describe('wellnessChartGeometry', () => {
  it('draws Sleep as one bar per night while the range has no weeks', () => {
    const geometry = wellnessChartGeometry(
      sectionOf({ key: 'sleep', weeks: null }, EIGHT_THEN_SEVEN_HOURS),
      viewOf('6w'),
    );

    const todayIndexInSixWeeks = 41;

    expect(geometry.marks).toBe('bars');
    expect(
      geometry.marks === 'bars' &&
        geometry.bars.map(({ firstDayIndex, lastDayIndex }) => [
          firstDayIndex,
          lastDayIndex,
        ]),
    ).toEqual([
      [todayIndexInSixWeeks - 17, todayIndexInSixWeeks - 17],
      [todayIndexInSixWeeks - 4, todayIndexInSixWeeks - 4],
    ]);
  });

  it('draws Sleep as one bar per week when the range has weeks', () => {
    const geometry = wellnessChartGeometry(
      sectionOf({ key: 'sleep', weeks: TWO_WEEKS_WITH_A_GAP_THEN_TODAY }, []),
      viewOf('1y', TWO_DAYS_A_POINT_OVER_A_YEAR),
    );

    const todayIndexInAYear = 364;

    expect(geometry.marks).toBe('bars');
    expect(
      geometry.marks === 'bars' &&
        geometry.bars.map(({ firstDayIndex, lastDayIndex }) => [
          firstDayIndex,
          lastDayIndex,
        ]),
    ).toEqual([
      [todayIndexInAYear - 21, todayIndexInAYear - 15],
      [todayIndexInAYear - 7, todayIndexInAYear - 1],
      [todayIndexInAYear, todayIndexInAYear],
    ]);
  });

  it('draws every other section as a line', () => {
    const geometry = wellnessChartGeometry(
      sectionOf({ key: 'hrv' }, HRV_WITH_A_GAP),
      viewOf('6w'),
    );

    expect(geometry.marks).toBe('line');
    expect(geometry.marks === 'line' && geometry.dots).toHaveLength(
      HRV_WITH_A_GAP.length,
    );
  });
});
