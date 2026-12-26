import Box from '@/components/Box';
import HealthDataConsentPrompt from '@/components/HealthDataConsentPrompt';
import FitnessCard from '@/components/home/FitnessCard';
import NextRaceCard from '@/components/home/NextRaceCard';
import WeightCard from '@/components/home/WeightCard';
import WellnessCard from '@/components/home/WellnessCard';
import type { NextRace } from '@/hooks/home/useNextRace';
import type { TodayCardsView } from '@/hooks/home/useTodayCardsView';
import type { Race } from '@/lib/races';

export default function TodayCards({
  view: { fitness, wellness, weight, consentPrompt, onEnterWeight },
  nextRace,
  onRacePress,
}: {
  view: TodayCardsView;
  nextRace: NextRace | undefined;
  onRacePress: (race: Race) => void;
}) {
  if (!fitness && !nextRace && !wellness && !weight && !consentPrompt) {
    return null;
  }

  return (
    <Box gap="md">
      {fitness && <FitnessCard state={fitness} />}
      {nextRace && <NextRaceCard next={nextRace} onPress={onRacePress} />}
      {wellness && <WellnessCard state={wellness} />}
      {weight && <WeightCard state={weight} onEnterWeight={onEnterWeight} />}
      {consentPrompt && <HealthDataConsentPrompt prompt={consentPrompt} />}
    </Box>
  );
}
