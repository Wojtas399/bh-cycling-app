import type { FitnessChartState } from '../hooks/fitness/useFitnessChart';
import type { WeightChartState } from '../hooks/weight/useWeightChart';

export type ChartStatus = (FitnessChartState | WeightChartState)['status'];

type LapsedChart = { status: 'notConnected' } | { status: 'off' };

export type ChartWithAccess<Chart> = Exclude<Chart, LapsedChart>;

export function offersLandscapeView({
  status,
}: {
  status: ChartStatus;
}): boolean {
  return status === 'ready';
}

export function keepsChartAccess<Chart extends { status: ChartStatus }>(
  chart: Chart,
): chart is ChartWithAccess<Chart> {
  return chart.status !== 'notConnected' && chart.status !== 'off';
}
