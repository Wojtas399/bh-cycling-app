import { fitnessRangeWindow } from './fitness';
import { fitnessSlotCentre, point, roundToTenthOfPoint } from './fitnessChart';
import type { Seconds } from './intervalsApi';
import { daysBetween, daysSinceMonday, fromLocalDateString } from './localDate';
import {
  type ChartDayDot,
  type ChartDot,
  type ChartTick,
  MOST_SCALE_STEPS,
  ROOM_FOR_TOP_LABEL_PT,
  type RangeChartFrame,
  type RangeChartView,
  dotRadiusInSlot,
  fittedScale,
  fittedScaleY,
  rangeChartFrame,
  rangeDayIndex,
  ticksClearOfAverageTag,
} from './rangeChart';
import type {
  WellnessSection,
  WellnessSectionKey,
  WellnessValue,
  WellnessWeek,
} from './wellnessDetails';

const BAR_SHARE_OF_SLOT = 0.6;
const BAR_MIN_WIDTH_PT = 1;
const SECONDS_PER_HOUR = 3600;
const SLEEP_SCALE_STEPS_HOURS = [1, 2, 3, 4, 6, 12] as const;
const LINE_SCALE_STEPS = [1, 2, 5, 10, 20, 25, 50, 100] as const;
const LEAST_LINE_MARGIN = 2;
const TOP_SCORE = 100;
const DAYS_PER_WEEK = 7;

export interface WellnessBar {
  x: number;
  y: number;
  width: number;
  height: number;
  firstDayIndex: number;
  lastDayIndex: number;
}

interface WellnessRangeFrame extends RangeChartFrame {
  cursorXs: number[];
}

interface WellnessChartFrame extends WellnessRangeFrame {
  averageY: number | null;
  yTicks: ChartTick[];
}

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

export interface WellnessLineChartGeometry extends WellnessChartFrame {
  line: string;
  dots: ChartDayDot[];
  dotRadius: number;
}

export type WellnessChartGeometry =
  | ({ marks: 'bars' } & WellnessBarChartGeometry)
  | ({ marks: 'line' } & WellnessLineChartGeometry);

export function wellnessChartGeometry(
  section: WellnessSection,
  view: RangeChartView,
): WellnessChartGeometry {
  if (section.key !== 'sleep') {
    return {
      marks: 'line',
      ...wellnessLineChartGeometry(
        section.key,
        section.days,
        section.average,
        view,
      ),
    };
  }

  return {
    marks: 'bars',
    ...(section.weeks === null
      ? sleepBarChartGeometry(section.days, section.average, view)
      : sleepWeekBarChartGeometry(section.weeks, section.average, view)),
  };
}

export function sleepBarChartGeometry(
  nights: WellnessValue[],
  average: Seconds | null,
  view: RangeChartView,
): WellnessBarChartGeometry {
  return sleepBars(
    nights.map(({ date, value }) => {
      const dayIndex = rangeDayIndex(date, view);

      return { firstDayIndex: dayIndex, lastDayIndex: dayIndex, value };
    }),
    average,
    wellnessRangeFrame(view),
  );
}

export function sleepWeekBarChartGeometry(
  weeks: WellnessWeek[],
  average: Seconds | null,
  view: RangeChartView,
): WellnessBarChartGeometry {
  const frame = wellnessRangeFrame(view);
  const mondayOffset = daysSinceMonday(
    fromLocalDateString(fitnessRangeWindow(view.today, view.range).oldest),
  );

  return sleepBars(
    weeks.map(({ firstDay, lastDay, average: value }) => ({
      firstDayIndex: rangeDayIndex(firstDay, view),
      lastDayIndex: rangeDayIndex(lastDay, view),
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
  spans: { firstDayIndex: number; lastDayIndex: number; value: Seconds }[],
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
    bars: spans.map(({ firstDayIndex, lastDayIndex, value }) => {
      const top = roundToTenthOfPoint(y(value));
      const width = Math.max(
        BAR_MIN_WIDTH_PT,
        (lastDayIndex - firstDayIndex + 1) *
          frame.slotWidth *
          BAR_SHARE_OF_SLOT,
      );

      return {
        x: roundToTenthOfPoint(
          spanCentre(firstDayIndex, lastDayIndex, frame.slotWidth) - width / 2,
        ),
        y: top,
        width: roundToTenthOfPoint(width),
        height: roundToTenthOfPoint(baseline - top),
        firstDayIndex,
        lastDayIndex,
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

export function wellnessLineChartGeometry(
  key: WellnessLineSectionKey,
  days: WellnessValue[],
  average: number | null,
  view: RangeChartView,
): WellnessLineChartGeometry {
  const frame = wellnessRangeFrame(view);
  const scale = fittedScale(
    days.map(({ value }) => value),
    {
      steps: LINE_SCALE_STEPS,
      leastMargin: LEAST_LINE_MARGIN,
      lowestPossible: 0,
      highestPossible: HIGHEST_POSSIBLE_VALUE[key],
    },
  );
  const y = fittedScaleY(scale, frame.plotHeight);
  const dots = days.map(({ date, value }) => {
    const dayIndex = rangeDayIndex(date, view);

    return {
      x: frame.cursorXs[dayIndex],
      y: roundToTenthOfPoint(y(value)),
      dayIndex,
    };
  });
  const averageY = average === null ? null : roundToTenthOfPoint(y(average));

  return {
    ...frame,
    line: lineJoiningNeighbouringDays(days, dots),
    dots,
    dotRadius: dotRadiusInSlot(frame.slotWidth),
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

export function barOnHeldDay(
  bars: readonly WellnessBar[],
  heldDayIndex: number,
): WellnessBar | null {
  'worklet';

  for (let index = 0; index < bars.length; index++) {
    const bar = bars[index];

    if (bar.firstDayIndex <= heldDayIndex && heldDayIndex <= bar.lastDayIndex) {
      return bar;
    }
  }

  return null;
}

export function dotOnHeldDay(
  dots: readonly ChartDayDot[],
  heldDayIndex: number,
): ChartDayDot | null {
  'worklet';

  for (let index = 0; index < dots.length; index++) {
    if (dots[index].dayIndex === heldDayIndex) return dots[index];
  }

  return null;
}

function lineJoiningNeighbouringDays(
  days: WellnessValue[],
  dots: ChartDot[],
): string {
  return dots
    .map((dot, index) => {
      const joinsPrevious =
        index > 0 && daysBetween(days[index - 1].date, days[index].date) === 1;

      return `${joinsPrevious ? 'L' : 'M'}${point(dot.x, dot.y)}`;
    })
    .join('');
}

function wellnessRangeFrame(view: RangeChartView): WellnessRangeFrame {
  const frame = rangeChartFrame(view);

  return {
    ...frame,
    cursorXs: Array.from({ length: frame.dayCount }, (_, index) =>
      roundToTenthOfPoint(fitnessSlotCentre(index, frame.slotWidth)),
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
