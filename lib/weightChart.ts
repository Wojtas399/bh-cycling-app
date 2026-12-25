import type { FitnessLabels, FitnessRange } from './fitness';
import { fitnessSlotCentre, point, roundToTenthOfPoint } from './fitnessChart';
import type { Kilograms } from './intervalsApi';
import type { LocalDateString } from './localDate';
import {
  type ChartDayDot,
  type ChartTick,
  type ChartXTick,
  dotRadiusInSlot,
  fittedScale,
  fittedScaleY,
  rangeChartFrame,
  rangeDayIndex,
  ticksClearOfAverageTag,
} from './rangeChart';
import type { WeightMeasurement } from './weight';
import { withPolishDecimalComma } from './withPolishDecimalComma';

const WEIGHT_SCALE = {
  steps: [0.5, 1, 2, 5, 10, 20, 50],
  leastMargin: 0.5,
} as const;

export interface WeightChartGeometry {
  plotWidth: number;
  plotHeight: number;
  line: string;
  dots: ChartDayDot[];
  dotRadius: number;
  averageY: number | null;
  yTicks: ChartTick[];
  xTicks: ChartXTick[];
}

export function weightChartGeometry(
  inDateOrder: WeightMeasurement[],
  average: Kilograms | null,
  range: FitnessRange,
  today: LocalDateString,
  size: { width: number; height: number },
  labels: Pick<FitnessLabels, 'monthsShort'>,
): WeightChartGeometry {
  const view = { range, today, size, labels };
  const { plotWidth, slotWidth, plotHeight, xTicks } = rangeChartFrame(view);
  const scale = fittedScale(
    inDateOrder.map(({ kilograms }) => kilograms),
    WEIGHT_SCALE,
  );
  const y = fittedScaleY(scale, plotHeight);
  const dots = inDateOrder.map(({ date, kilograms }) => {
    const dayIndex = rangeDayIndex(date, view);

    return {
      x: roundToTenthOfPoint(fitnessSlotCentre(dayIndex, slotWidth)),
      y: roundToTenthOfPoint(y(kilograms)),
      dayIndex,
    };
  });
  const averageY = average === null ? null : roundToTenthOfPoint(y(average));

  return {
    plotWidth,
    plotHeight,
    line: dots
      .map((dot, index) => `${index === 0 ? 'M' : 'L'}${point(dot.x, dot.y)}`)
      .join(''),
    dots,
    dotRadius: dotRadiusInSlot(slotWidth),
    averageY,
    yTicks: ticksClearOfAverageTag(
      scale.ticks.map(kilograms => ({
        y: y(kilograms),
        label: yTickLabel(kilograms),
      })),
      averageY,
    ),
    xTicks,
  };
}

function yTickLabel(kilograms: Kilograms): string {
  return Number.isInteger(kilograms)
    ? `${kilograms}`
    : withPolishDecimalComma(kilograms, 1);
}

export function nearestWeightIndexAt(
  x: number,
  dotXs: readonly number[],
): number | null {
  'worklet';

  if (dotXs.length === 0) return null;

  let nearest = 0;

  for (let index = 1; index < dotXs.length; index++) {
    if (Math.abs(dotXs[index] - x) < Math.abs(dotXs[nearest] - x)) {
      nearest = index;
    }
  }

  return nearest;
}
