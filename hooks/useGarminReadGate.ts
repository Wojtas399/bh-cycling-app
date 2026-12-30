import { useGarminConnection } from './useGarminConnection';
import { useHealthDataConsent } from './useHealthDataConsent';
import { type GarminReadGate, garminReadGate } from '@/lib/garminConnection';

export function useGarminReadGate(): GarminReadGate {
  return garminReadGate(useHealthDataConsent(), useGarminConnection());
}
