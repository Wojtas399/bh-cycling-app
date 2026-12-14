import {
  type FitnessLabels,
  type FitnessRange,
  fitnessRangeWindow,
} from './fitness';
import {
  fitnessSlotCentre,
  point,
  roundToTenthOfPoint,
  xTickLabel,
} from './fitnessChart';
import type { Seconds } from './intervalsApi';
import {
  type LocalDateString,
  addDays,
  daysBetween,
  daysSinceMonday,
  fromLocalDateString,
  toLocalDateString,
} from './localDate';
import type {
  WellnessSectionKey,
  WellnessValue,
  WellnessWeek,
} from './wellnessDetails';

const Y_LABEL_GUTTER_RIGHT_OF_PLOT_PT = 28;
const ROOM_FOR_TOP_LABEL_PT = 6;
const X_LABEL_STRIP_PT = 20;
const Y_LABEL_CLEARANCE_FROM_AVERAGE_TAG_PT = 12;
const BAR_SHARE_OF_SLOT = 0.6;
const BAR_MIN_WIDTH_PT = 1;
const SECONDS_PER_HOUR = 3600;
const SLEEP_SCALE_STEPS_HOURS = [1, 2, 3, 4, 6, 12] as const;
const MOST_SCALE_STEPS = 4;
const LINE_SCALE_STEPS = [1, 2, 5, 10, 20, 25, 50, 100] as const;
const LINE_MARGIN_SHARE_OF_SPREAD = 0.15;
const LEAST_LINE_MARGIN = 2;
const LARGEST_DOT_RADIUS_PT = 3.5;
const SMALLEST_DOT_RADIUS_PT = 1.5;
const DOT_RADIUS_SHARE_OF_DAY = 0.8;
const TOP_SCORE = 100;
const DAYS_PER_WEEK = 7;

export interface WellnessChartTick {
  y: number;
  label: string | null;
}

export interface WellnessBar {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface WellnessChartFrame {
  plotWidth: number;
  slotWidth: number;
  dayCount: number;
  cursorXs: number[];
  plotHeight: number;
  averageY: number | null;
  yTicks: WellnessChartTick[];
  xTicks: { x: number; label: string }[];
}

type WellnessRangeFrame = Omit<WellnessChartFrame, 'averageY' | 'yTicks'>;

export interface WellnessBarChartGeometry extends WellnessChartFrame {
  bars: WellnessBar[];
}

export type WellnessLineSectionKey = Exclude<WellnessSectionKey, 'sleep'>;

const HIGHEST_POSSIBLE_VALUE: Record<WellnessLineSectionKey, number> = {
  readiness: TOP_SCORE,
  sleepScore: TOP_SCORE,
  hrv: Infinity,
  restingHr: Infinity,
};

export interface WellnessChartDot {
  x: number;
  y: number;
}

export interface WellnessLineChartGeometry extends WellnessChartFrame {
  line: string;
  dots: WellnessChartDot[];
  dotRadius: number;
}

export function sleepBarChartGeometry(
  nights: WellnessValue[],
  average: Seconds | null,
  range: FitnessRange,
  today: LocalDateString,
  size: { width: number; height: number },
  labels: Pick<FitnessLabels, 'monthsShort'>,
): WellnessBarChartGeometry {
  const { oldest } = fitnessRangeWindow(today, range);

  return sleepBars(
    nights.map(({ date, value }) => {
      const index = daysBetween(oldest, date);

      return { firstIndex: index, lastIndex: index, value };
    }),
    average,
    rangeFrame(range, today, size, labels),
  );
}

export function sleepWeekBarChartGeometry(
  weeks: WellnessWeek[],
  average: Seconds | null,
  range: FitnessRange,
  today: LocalDateString,
  size: { width: number; height: number },
  labels: Pick<FitnessLabels, 'monthsShort'>,
): WellnessBarChartGeometry {
  const { oldest } = fitnessRangeWindow(today, range);
  const frame = rangeFrame(range, today, size, labels);
  const mondayOffset = daysSinceMonday(fromLocalDateString(oldest));

  return sleepBars(
    weeks.map(({ firstDay, lastDay, average: value }) => ({
      firstIndex: daysBetween(oldest, firstDay),
      lastIndex: daysBetween(oldest, lastDay),
      value,
    })),
    average,
    {
      ...frame,
      cursorXs: frame.cursorXs.map((_, index) => {
        const daysIntoWeek = (mondayOffset + index) % DAYS_PER_WEEK;

        return roundToTenthOfPoint(
          spanCentre(
            Math.max(0, index - daysIntoWeek),
            Math.min(
              frame.dayCount - 1,
              index + DAYS_PER_WEEK - 1 - daysIntoWeek,
            ),
            frame.slotWidth,
          ),
        );
      }),
    },
  );
}

function sleepBars(
  spans: { firstIndex: number; lastIndex: number; value: Seconds }[],
  average: Seconds | null,
  frame: WellnessRangeFrame,
): WellnessBarChartGeometry {
  const baseline = frame.plotHeight;
  const scale = hoursScale(Math.max(0, ...spans.map(({ value }) => value)));
  const y = (seconds: Seconds) =>
    baseline -
    (seconds / SECONDS_PER_HOUR / scale.topHours) *
      (baseline - ROOM_FOR_TOP_LABEL_PT);
  const averageY = average === null ? null : roundToTenthOfPoint(y(average));

  return {
    ...frame,
    bars: spans.map(({ firstIndex, lastIndex, value }) => {
      const top = roundToTenthOfPoint(y(value));
      const width = Math.max(
        BAR_MIN_WIDTH_PT,
        (lastIndex - firstIndex + 1) * frame.slotWidth * BAR_SHARE_OF_SLOT,
      );

      return {
        x: roundToTenthOfPoint(
          spanCentre(firstIndex, lastIndex, frame.slotWidth) - width / 2,
        ),
        y: top,
        width: roundToTenthOfPoint(width),
        height: roundToTenthOfPoint(baseline - top),
      };
    }),
    averageY,
    yTicks: ticksClearOfAverageTag(
      scale.ticksHours.map(hours => ({
        y: roundToTenthOfPoint(y(hours * SECONDS_PER_HOUR)),
        label: `${hours}h`,
      })),
      averageY,
    ),
  };
}

function spanCentre(
  firstIndex: number,
  lastIndex: number,
  slotWidth: number,
): number {
  return (slotWidth * (firstIndex + lastIndex + 1)) / 2;
}

export function wellnessDayIndex(
  day: LocalDateString,
  range: FitnessRange,
  today: LocalDateString,
): number {
  return daysBetween(fitnessRangeWindow(today, range).oldest, day);
}

export function wellnessDayAt(
  index: number,
  range: FitnessRange,
  today: LocalDateString,
): LocalDateString {
  return toLocalDateString(
    addDays(
      fromLocalDateString(fitnessRangeWindow(today, range).oldest),
      index,
    ),
  );
}

export function wellnessLineChartGeometry(
  key: WellnessLineSectionKey,
  days: WellnessValue[],
  average: number | null,
  range: FitnessRange,
  today: LocalDateString,
  size: { width: number; height: number },
  labels: Pick<FitnessLabels, 'monthsShort'>,
): WellnessLineChartGeometry {
  const frame = rangeFrame(range, today, size, labels);
  const { oldest } = fitnessRangeWindow(today, range);
  const scale = fittedScale(
    days.map(({ value }) => value),
    HIGHEST_POSSIBLE_VALUE[key],
  );
  const y = (value: number) =>
    ROOM_FOR_TOP_LABEL_PT +
    ((scale.max - value) / (scale.max - scale.min)) *
      (frame.plotHeight - ROOM_FOR_TOP_LABEL_PT);
  const dots = days.map(({ date, value }) => ({
    x: frame.cursorXs[daysBetween(oldest, date)],
    y: roundToTenthOfPoint(y(value)),
  }));
  const averageY = average === null ? null : roundToTenthOfPoint(y(average));

  return {
    ...frame,
    line: lineJoiningNeighbouringDays(days, dots),
    dots,
    dotRadius: Math.min(
      LARGEST_DOT_RADIUS_PT,
      Math.max(
        SMALLEST_DOT_RADIUS_PT,
        frame.slotWidth * DOT_RADIUS_SHARE_OF_DAY,
      ),
    ),
    averageY,
    yTicks: ticksClearOfAverageTag(
      scale.ticks.map(value => ({
        y: roundToTenthOfPoint(y(value)),
        label: `${value}`,
      })),
      averageY,
    ),
  };
}

function lineJoiningNeighbouringDays(
  days: WellnessValue[],
  dots: WellnessChartDot[],
): string {
  return dots
    .map((dot, index) => {
      const joinsPrevious =
        index > 0 && daysBetween(days[index - 1].date, days[index].date) === 1;

      return `${joinsPrevious ? 'L' : 'M'}${point(dot.x, dot.y)}`;
    })
    .join('');
}

function rangeFrame(
  range: FitnessRange,
  today: LocalDateString,
  size: { width: number; height: number },
  labels: Pick<FitnessLabels, 'monthsShort'>,
): WellnessRangeFrame {
  const { oldest } = fitnessRangeWindow(today, range);
  const dayCount = daysBetween(oldest, today) + 1;
  const plotWidth = Math.max(0, size.width - Y_LABEL_GUTTER_RIGHT_OF_PLOT_PT);
  const slotWidth = plotWidth / dayCount;
  const firstDay = fromLocalDateString(oldest);

  return {
    plotWidth,
    slotWidth,
    dayCount,
    cursorXs: Array.from({ length: dayCount }, (_, index) =>
      roundToTenthOfPoint(fitnessSlotCentre(index, slotWidth)),
    ),
    plotHeight:
      ROOM_FOR_TOP_LABEL_PT +
      Math.max(0, size.height - ROOM_FOR_TOP_LABEL_PT - X_LABEL_STRIP_PT),
    xTicks: Array.from({ length: dayCount }, (_, index) => {
      const label = xTickLabel(addDays(firstDay, index), range, labels);

      return label === null
        ? []
        : [{ x: fitnessSlotCentre(index, slotWidth), label }];
    }).flat(),
  };
}

function ticksClearOfAverageTag(
  ticks: { y: number; label: string }[],
  averageY: number | null,
): WellnessChartTick[] {
  return ticks.map(({ y, label }) => ({
    y,
    label:
      averageY !== null &&
      Math.abs(y - averageY) < Y_LABEL_CLEARANCE_FROM_AVERAGE_TAG_PT
        ? null
        : label,
  }));
}

function fittedScale(
  values: number[],
  highestPossible: number,
): {
  min: number;
  max: number;
  ticks: number[];
} {
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  const margin = Math.max(
    LEAST_LINE_MARGIN,
    (highest - lowest) * LINE_MARGIN_SHARE_OF_SPREAD,
  );
  const bottom = Math.max(0, lowest - margin);
  const top = Math.min(highestPossible, highest + margin);
  const step =
    LINE_SCALE_STEPS.find(
      candidate =>
        Math.ceil(top / candidate) - Math.floor(bottom / candidate) <=
        MOST_SCALE_STEPS,
    ) ?? LINE_SCALE_STEPS[LINE_SCALE_STEPS.length - 1];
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

function hoursScale(longest: Seconds): {
  topHours: number;
  ticksHours: number[];
} {
  const longestHours = longest / SECONDS_PER_HOUR;
  const step =
    SLEEP_SCALE_STEPS_HOURS.find(
      candidate => Math.ceil(longestHours / candidate) <= MOST_SCALE_STEPS,
    ) ?? SLEEP_SCALE_STEPS_HOURS[SLEEP_SCALE_STEPS_HOURS.length - 1];
  const steps = Math.max(1, Math.ceil(longestHours / step));

  return {
    topHours: steps * step,
    ticksHours: Array.from(
      { length: steps + 1 },
      (_, index) => (steps - index) * step,
    ),
  };
}
