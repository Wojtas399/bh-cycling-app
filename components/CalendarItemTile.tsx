import ActivityTile from '@/components/ActivityTile';
import WorkoutTile from '@/components/WorkoutTile';
import RaceTile from '@/components/race/RaceTile';
import type { CalendarItem, UnplannedActivity } from '@/lib/calendarItems';
import type { Race } from '@/lib/races';
import type { WithheldActivityRef } from '@/lib/withheldActivity';
import type { CalendarWorkout } from '@/lib/workoutStatus';

export interface CalendarItemTileProps {
  item: CalendarItem;
  dayLabel?: string;
  onWorkoutPress: (workout: CalendarWorkout) => void;
  onActivityPress: (activity: UnplannedActivity) => void;
  onWithheldActivityPress: (activity: WithheldActivityRef) => void;
  onRacePress: (race: Race) => void;
}

export default function CalendarItemTile({
  item,
  dayLabel,
  onWorkoutPress,
  onActivityPress,
  onWithheldActivityPress,
  onRacePress,
}: CalendarItemTileProps) {
  if (item.kind === 'race') {
    const { race, activity } = item;

    return (
      <RaceTile
        item={item}
        dayLabel={dayLabel}
        onPress={
          activity ? () => onActivityPress(activity) : () => onRacePress(race)
        }
      />
    );
  }

  if (item.kind === 'activity') {
    const { activity } = item;

    return (
      <ActivityTile
        activity={activity}
        dayLabel={dayLabel}
        onPress={
          activity.isWithheldActivity
            ? () => onWithheldActivityPress(activity)
            : () => onActivityPress(activity)
        }
      />
    );
  }

  const { workout } = item;

  return (
    <WorkoutTile
      title={workout.name}
      dayLabel={dayLabel}
      status={workout.status}
      garminDevice={workout.garminDevice}
      durationSeconds={workout.durationSeconds}
      blocks={workout.blocks}
      completedWithWithheldActivity={workout.completedWithWithheldActivity}
      compliance={workout.compliance}
      onPress={() => onWorkoutPress(workout)}
    />
  );
}
