import Box from '@/components/Box';
import HealthDataConsentPrompt from '@/components/HealthDataConsentPrompt';
import FitnessCard from '@/components/home/FitnessCard';
import NextRaceCard from '@/components/home/NextRaceCard';
import type { ShownConsentPrompt } from '@/hooks/home/useHomeView';
import type { NextRace } from '@/hooks/home/useNextRace';
import type { ShownTodayCardsState } from '@/hooks/home/useTodayCards';
import type { Race } from '@/lib/races';

export default function HomeCardsAboveList({
  consentPrompt,
  fitness,
  nextRace,
  onRacePress,
}: {
  consentPrompt: ShownConsentPrompt | null;
  fitness: ShownTodayCardsState | null;
  nextRace: NextRace | null;
  onRacePress: (race: Race) => void;
}) {
  if (!consentPrompt && !fitness && !nextRace) return null;

  return (
    <Box gap="md">
      {consentPrompt && (
        <HealthDataConsentPrompt
          prompt={consentPrompt.prompt}
          onDecline={consentPrompt.onDecline}
        />
      )}
      {fitness && <FitnessCard state={fitness} />}
      {nextRace && <NextRaceCard next={nextRace} onPress={onRacePress} />}
    </Box>
  );
}
