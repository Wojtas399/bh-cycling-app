import {
  type FitnessLabels,
  type FitnessRange,
  fitnessRangeWindow,
} from './fitness';
import { fitnessSlotCentre, xTickLabel } from './fitnessChart';
import {
  type LocalDateString,
  addDays,
  daysBetween,
  fromLocalDateString,
  toLocalDateString,
} from './localDate';

export const ROOM_FOR_TOP_LABEL_PT = 6;

export const MOST_SCALE_STEPS = 4;

const Y_LABEL_GUTTER_RIGHT_OF_PLOT_PT = 28;
const X_LABEL_STRIP_PT = 20;
const Y_LABEL_CLEARANCE_FROM_AVERAGE_TAG_PT = 12;
const MARGIN_SHARE_OF_SPREAD = 0.15;
const LARGEST_DOT_RADIUS_PT = 3.5;
const SMALLEST_DOT_RADIUS_PT = 1.5;
const DOT_RADIUS_SHARE_OF_DAY = 0.8;

export interface RangeDays {
  range: FitnessRange;
  today: LocalDateString;
}

export interface RangeChartView extends RangeDays {
  size: { width: number; height: number };
  labels: Pick<FitnessLabels, 'monthsShort'>;
}

export interface ChartDot {
  x: number;
  y: number;
}

export interface ChartDayDot extends ChartDot {
  dayIndex: number;
}

export interface ChartRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ChartTick {
  y: number;
  label: string | null;
}

export interface ChartXTick {
  x: number;
  label: string;
}

export interface RangeChartFrame {
  plotWidth: number;
  slotWidth: number;
  dayCount: number;
  plotHeight: number;
  xTicks: ChartXTick[];
}

export function rangeChartFrame(view: RangeChartView): RangeChartFrame {
  const dayCount = rangeDayIndex(view.today, view) + 1;
  const plotWidth = Math.max(
    0,
    view.size.width - Y_LABEL_GUTTER_RIGHT_OF_PLOT_PT,
  );
  const slotWidth = plotWidth / dayCount;
  const firstDay = fromLocalDateString(rangeDayAt(0, view));

  return {
    plotWidth,
    slotWidth,
    dayCount,
    plotHeight:
      ROOM_FOR_TOP_LABEL_PT +
      Math.max(0, view.size.height - ROOM_FOR_TOP_LABEL_PT - X_LABEL_STRIP_PT),
    xTicks: Array.from({ length: dayCount }, (_, index) => {
      const label = xTickLabel(
        addDays(firstDay, index),
        view.range,
        view.labels,
      );

      return label === null
        ? []
        : [{ x: fitnessSlotCentre(index, slotWidth), label }];
    }).flat(),
  };
}

export function rangeDayIndex(
  day: LocalDateString,
  { range, today }: RangeDays,
): number {
  return daysBetween(fitnessRangeWindow(today, range).oldest, day);
}

export function rangeDayAt(
  index: number,
  { range, today }: RangeDays,
): LocalDateString {
  return toLocalDateString(
    addDays(
      fromLocalDateString(fitnessRangeWindow(today, range).oldest),
      index,
    ),
  );
}

export function markOnDay<Mark extends { dayIndex: number }>(
  marks: readonly Mark[],
  dayIndex: number,
): Mark | null {
  'worklet';

  return marks.find(mark => mark.dayIndex === dayIndex) ?? null;
}

export interface FittedScale {
  min: number;
  max: number;
  ticks: number[];
}

export function fittedScale(
  values: number[],
  {
    steps,
    leastMargin,
    lowestPossible = -Infinity,
    highestPossible = Infinity,
  }: {
    steps: readonly number[];
    leastMargin: number;
    lowestPossible?: number;
    highestPossible?: number;
  },
): FittedScale {
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  const margin = Math.max(
    leastMargin,
    (highest - lowest) * MARGIN_SHARE_OF_SPREAD,
  );
  const bottom = Math.max(lowestPossible, lowest - margin);
  const top = Math.min(highestPossible, highest + margin);
  const step =
    steps.find(
      candidate =>
        Math.ceil(top / candidate) - Math.floor(bottom / candidate) <=
        MOST_SCALE_STEPS,
    ) ?? steps[steps.length - 1];
  const lowestStep = Math.floor(bottom / step);
  const highestStep = Math.ceil(top / step);

  return {
    min: lowestStep * step,
    max: highestStep * step,
    ticks: Array.from(
      { length: highestStep - lowestStep + 1 },
      (_, index) => (highestStep - index) * step,
    ),
  };
}

export function fittedScaleY(
  { min, max }: FittedScale,
  plotHeight: number,
): (value: number) => number {
  const drawnHeight = plotHeight - ROOM_FOR_TOP_LABEL_PT;

  return value =>
    ROOM_FOR_TOP_LABEL_PT + ((max - value) / (max - min)) * drawnHeight;
}

export function dotRadiusInSlot(slotWidth: number): number {
  return Math.min(
    LARGEST_DOT_RADIUS_PT,
    Math.max(SMALLEST_DOT_RADIUS_PT, slotWidth * DOT_RADIUS_SHARE_OF_DAY),
  );
}

export function ticksClearOfAverageTag(
  ticks: { y: number; label: string }[],
  averageY: number | null,
): ChartTick[] {
  return ticks.map(({ y, label }) => ({
    y,
    label:
      averageY !== null &&
      Math.abs(y - averageY) < Y_LABEL_CLEARANCE_FROM_AVERAGE_TAG_PT
        ? null
        : label,
  }));
}
