import Box from '@/components/Box';
import HealthDataConsentPrompt from '@/components/HealthDataConsentPrompt';
import FitnessCard from '@/components/home/FitnessCard';
import NextRaceCard from '@/components/home/NextRaceCard';
import type { FitnessSlot } from '@/hooks/home/useHomeView';
import type { NextRace } from '@/hooks/home/useNextRace';
import type { Race } from '@/lib/races';

export default function HomeCardsAboveList({
  fitnessSlot,
  nextRace,
  onRacePress,
}: {
  fitnessSlot: FitnessSlot | null;
  nextRace: NextRace | null;
  onRacePress: (race: Race) => void;
}) {
  if (!fitnessSlot && !nextRace) return null;

  return (
    <Box gap="md">
      {fitnessSlot?.card === 'fitness' && (
        <FitnessCard state={fitnessSlot.state} />
      )}
      {fitnessSlot?.card === 'consentPrompt' && (
        <HealthDataConsentPrompt
          prompt={fitnessSlot.prompt}
          onDecline={fitnessSlot.onDecline}
        />
      )}
      {nextRace && <NextRaceCard next={nextRace} onPress={onRacePress} />}
    </Box>
  );
}
