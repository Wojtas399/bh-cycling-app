import { useActivityDetails } from '@/hooks/activity/useActivityDetails';
import { type ProfileCard, buildProfileCard } from '@/lib/profileCard';
import type { WorkoutDetails } from '@/lib/workoutDetails';

export function useProfileCard(
  workout: Pick<
    WorkoutDetails,
    'rideSteps' | 'rideSettings' | 'recordedActivity'
  >,
): ProfileCard | null {
  const { query } = useActivityDetails(workout.recordedActivity);
  const activity = query.data;

  return buildProfileCard(
    {
      planned: workout.rideSteps,
      ...(activity &&
        !activity.isWithheldActivity && { recorded: activity.recorded }),
    },
    workout.rideSettings,
  );
}
