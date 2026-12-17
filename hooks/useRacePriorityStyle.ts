import { useSurfaceContrast } from '@/hooks/useSurfaceContrast';
import {
  type RacePriorityStyle,
  racePriorityStyle,
} from '@/lib/racePriorityStyle';
import type { RacePriority } from '@/lib/races';

export function useRacePriorityStyle(
  priority: RacePriority,
): RacePriorityStyle {
  return racePriorityStyle(priority, useSurfaceContrast());
}
