import type { FitnessChartState } from '../hooks/fitness/useFitnessChart';
import type { WeightChartState } from '../hooks/weight/useWeightChart';

type ChartStatus = (FitnessChartState | WeightChartState)['status'];

type LapsedChart = { status: 'notConnected' } | { status: 'off' };

export function offersLandscapeView({
  status,
}: {
  status: ChartStatus;
}): boolean {
  return status === 'ready';
}

export function keepsChartAccess<Chart extends { status: ChartStatus }>(
  chart: Chart,
): chart is Exclude<Chart, LapsedChart> {
  return chart.status !== 'notConnected' && chart.status !== 'off';
}
