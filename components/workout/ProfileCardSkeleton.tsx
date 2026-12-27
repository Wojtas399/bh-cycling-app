import Box from '@/components/Box';
import SkeletonBar from '@/components/SkeletonBar';
import { profilePlotHeight } from '@/components/workout/ProfileWithTimeAxis';
import WorkoutDetailsCard from '@/components/workout/WorkoutDetailsCard';

const ZONES_OF_A_TYPICAL_RIDE = [1, 2, 3, 4, 5];
const EXPAND_BUTTON_SIZE = 18;

export default function ProfileCardSkeleton() {
  return (
    <WorkoutDetailsCard>
      <Box gap="base">
        <Box gap="xs">
          <Box style={{ height: EXPAND_BUTTON_SIZE }} />
          <SkeletonBar width="100%" height={profilePlotHeight(1)} />
        </Box>
        <Box gap="xs">
          {ZONES_OF_A_TYPICAL_RIDE.map(zone => (
            <SkeletonBar
              key={zone}
              width="100%"
              height={8}
              marginVertical={4}
            />
          ))}
        </Box>
      </Box>
    </WorkoutDetailsCard>
  );
}
