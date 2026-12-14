import {
  type FitnessLabels,
  type FitnessRange,
  fitnessRangeWindow,
} from './fitness';
import {
  fitnessSlotCentre,
  roundToTenthOfPoint,
  xTickLabel,
} from './fitnessChart';
import type { Seconds } from './intervalsApi';
import {
  type LocalDateString,
  addDays,
  daysBetween,
  fromLocalDateString,
} from './localDate';
import type { WellnessValue } from './wellnessDetails';

const Y_LABEL_GUTTER_RIGHT_OF_PLOT_PT = 28;
const ROOM_FOR_TOP_LABEL_PT = 6;
const X_LABEL_STRIP_PT = 20;
const Y_LABEL_CLEARANCE_FROM_AVERAGE_TAG_PT = 12;
const BAR_SHARE_OF_SLOT = 0.6;
const BAR_MIN_WIDTH_PT = 1;
const SECONDS_PER_HOUR = 3600;
const SLEEP_SCALE_STEPS_HOURS = [1, 2, 3, 4, 6, 12] as const;
const MOST_SCALE_STEPS = 4;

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

export interface WellnessBarChartGeometry {
  plotWidth: number;
  slotWidth: number;
  plotHeight: number;
  bars: WellnessBar[];
  averageY: number | null;
  yTicks: WellnessChartTick[];
  xTicks: { x: number; label: string }[];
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
  const dayCount = daysBetween(oldest, today) + 1;
  const plotWidth = Math.max(0, size.width - Y_LABEL_GUTTER_RIGHT_OF_PLOT_PT);
  const slotWidth = plotWidth / dayCount;
  const plotHeight = Math.max(
    0,
    size.height - ROOM_FOR_TOP_LABEL_PT - X_LABEL_STRIP_PT,
  );
  const baseline = ROOM_FOR_TOP_LABEL_PT + plotHeight;
  const scale = hoursScale(Math.max(0, ...nights.map(({ value }) => value)));
  const y = (seconds: Seconds) =>
    baseline - (seconds / SECONDS_PER_HOUR / scale.topHours) * plotHeight;
  const barWidth = Math.max(BAR_MIN_WIDTH_PT, slotWidth * BAR_SHARE_OF_SLOT);
  const averageY = average === null ? null : roundToTenthOfPoint(y(average));
  const firstDay = fromLocalDateString(oldest);

  return {
    plotWidth,
    slotWidth,
    plotHeight: baseline,
    bars: nights.map(({ date, value }) => {
      const top = roundToTenthOfPoint(y(value));

      return {
        x: roundToTenthOfPoint(
          fitnessSlotCentre(daysBetween(oldest, date), slotWidth) -
            barWidth / 2,
        ),
        y: top,
        width: roundToTenthOfPoint(barWidth),
        height: roundToTenthOfPoint(baseline - top),
      };
    }),
    averageY,
    yTicks: scale.ticksHours.map(hours => {
      const tickY = roundToTenthOfPoint(y(hours * SECONDS_PER_HOUR));
      const underAverageTag =
        averageY !== null &&
        Math.abs(tickY - averageY) < Y_LABEL_CLEARANCE_FROM_AVERAGE_TAG_PT;

      return { y: tickY, label: underAverageTag ? null : `${hours}h` };
    }),
    xTicks: Array.from({ length: dayCount }, (_, index) => {
      const label = xTickLabel(addDays(firstDay, index), range, labels);

      return label === null
        ? []
        : [{ x: fitnessSlotCentre(index, slotWidth), label }];
    }).flat(),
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
