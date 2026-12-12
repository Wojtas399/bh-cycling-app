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
import type { Kilograms } from './intervalsApi';
import {
  type LocalDateString,
  addDays,
  daysBetween,
  fromLocalDateString,
} from './localDate';
import type { WeightMeasurement } from './weight';
import { withPolishDecimalComma } from './withPolishDecimalComma';

const Y_LABEL_GUTTER_RIGHT_OF_PLOT_PT = 28;
const ROOM_FOR_TOP_LABEL_PT = 6;
const X_LABEL_STRIP_PT = 20;
const MARGIN_SHARE_OF_SPREAD = 0.15;
const LEAST_MARGIN_KG = 0.5;
const SCALE_STEPS_KG = [0.5, 1, 2, 5, 10, 20, 50] as const;
const MOST_SCALE_STEPS = 4;
const LARGEST_DOT_RADIUS_PT = 3.5;
const SMALLEST_DOT_RADIUS_PT = 1.5;
const DOT_RADIUS_SHARE_OF_DAY = 0.8;
const Y_LABEL_CLEARANCE_FROM_AVERAGE_TAG_PT = 12;

export interface WeightChartGeometry {
  plotWidth: number;
  plotHeight: number;
  line: string;
  dots: WeightChartDot[];
  dotRadius: number;
  averageY: number | null;
  yTicks: { y: number; label: string | null }[];
  xTicks: { x: number; label: string }[];
}

export interface WeightChartDot {
  x: number;
  y: number;
}

export function weightChartGeometry(
  inDateOrder: WeightMeasurement[],
  average: Kilograms | null,
  range: FitnessRange,
  today: LocalDateString,
  size: { width: number; height: number },
  labels: Pick<FitnessLabels, 'monthsShort'>,
): WeightChartGeometry {
  const { oldest } = fitnessRangeWindow(today, range);
  const dayCount = daysBetween(oldest, today) + 1;
  const plotWidth = Math.max(0, size.width - Y_LABEL_GUTTER_RIGHT_OF_PLOT_PT);
  const slotWidth = plotWidth / dayCount;
  const plotHeight = Math.max(
    0,
    size.height - ROOM_FOR_TOP_LABEL_PT - X_LABEL_STRIP_PT,
  );
  const scale = fittedScale(inDateOrder.map(({ kilograms }) => kilograms));
  const y = (kilograms: Kilograms) =>
    ROOM_FOR_TOP_LABEL_PT +
    ((scale.max - kilograms) / (scale.max - scale.min)) * plotHeight;
  const dots = inDateOrder.map(({ date, kilograms }) => ({
    x: roundToTenthOfPoint(
      fitnessSlotCentre(daysBetween(oldest, date), slotWidth),
    ),
    y: roundToTenthOfPoint(y(kilograms)),
  }));
  const firstDay = fromLocalDateString(oldest);
  const averageY = average === null ? null : roundToTenthOfPoint(y(average));
  const underAverageTag = (tickY: number) =>
    averageY !== null &&
    Math.abs(tickY - averageY) < Y_LABEL_CLEARANCE_FROM_AVERAGE_TAG_PT;

  return {
    plotWidth,
    plotHeight: ROOM_FOR_TOP_LABEL_PT + plotHeight,
    line: dots
      .map((dot, index) => `${index === 0 ? 'M' : 'L'}${point(dot.x, dot.y)}`)
      .join(''),
    dots,
    dotRadius: Math.min(
      LARGEST_DOT_RADIUS_PT,
      Math.max(SMALLEST_DOT_RADIUS_PT, slotWidth * DOT_RADIUS_SHARE_OF_DAY),
    ),
    averageY,
    yTicks: scale.ticks.map(kilograms => {
      const tickY = y(kilograms);

      return {
        y: tickY,
        label: underAverageTag(tickY) ? null : yTickLabel(kilograms),
      };
    }),
    xTicks: Array.from({ length: dayCount }, (_, index) => {
      const label = xTickLabel(addDays(firstDay, index), range, labels);

      return label === null
        ? []
        : [{ x: fitnessSlotCentre(index, slotWidth), label }];
    }).flat(),
  };
}

function yTickLabel(kilograms: Kilograms): string {
  return Number.isInteger(kilograms)
    ? `${kilograms}`
    : withPolishDecimalComma(kilograms, 1);
}

function fittedScale(kilograms: Kilograms[]): {
  min: Kilograms;
  max: Kilograms;
  ticks: Kilograms[];
} {
  const lowest = Math.min(...kilograms);
  const highest = Math.max(...kilograms);
  const margin = Math.max(
    LEAST_MARGIN_KG,
    (highest - lowest) * MARGIN_SHARE_OF_SPREAD,
  );
  const bottom = lowest - margin;
  const top = highest + margin;
  const step =
    SCALE_STEPS_KG.find(
      candidate =>
        Math.ceil(top / candidate) - Math.floor(bottom / candidate) <=
        MOST_SCALE_STEPS,
    ) ?? SCALE_STEPS_KG[SCALE_STEPS_KG.length - 1];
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

export function nearestWeightIndexAt(
  x: number,
  dotXs: readonly number[],
): number {
  'worklet';

  let nearest = 0;

  for (let index = 1; index < dotXs.length; index++) {
    if (Math.abs(dotXs[index] - x) < Math.abs(dotXs[nearest] - x)) {
      nearest = index;
    }
  }

  return nearest;
}
