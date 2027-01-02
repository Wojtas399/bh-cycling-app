import { isRideType } from './cyclingWorkout';

export type ActivityKind = 'cycling' | 'foot' | 'other';

const FOOT_TYPES: ReadonlySet<string> = new Set([
  'Run',
  'TrailRun',
  'VirtualRun',
  'Walk',
  'Hike',
]);

export function activityKind(type: string): ActivityKind {
  if (isRideType(type)) return 'cycling';

  return FOOT_TYPES.has(type) ? 'foot' : 'other';
}
