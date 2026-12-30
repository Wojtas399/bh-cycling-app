import { useGarminConnection } from './useGarminConnection';
import { useGarminFeatureSwitch } from './useGarminFeatureSwitch';
import { useIntervalsConnection } from './useIntervalsConnection';
import { type GarminRow, garminRow } from '@/lib/garminConnection';

export function useGarminRow(): GarminRow {
  return garminRow(
    useGarminConnection(),
    useIntervalsConnection(),
    useGarminFeatureSwitch(),
  );
}
