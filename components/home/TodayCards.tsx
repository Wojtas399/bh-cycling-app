import Box from '@/components/Box';
import HealthDataConsentPrompt from '@/components/HealthDataConsentPrompt';
import FitnessCard from '@/components/home/FitnessCard';
import WeightCard from '@/components/home/WeightCard';
import WellnessCard from '@/components/home/WellnessCard';
import type { TodayCardsView } from '@/hooks/home/useTodayCardsView';

export default function TodayCards({
  view: { fitnessAndWellness, weight, consentPrompt, onEnterWeight },
}: {
  view: TodayCardsView;
}) {
  if (!fitnessAndWellness && !weight && !consentPrompt) return null;

  return (
    <Box gap="md">
      {fitnessAndWellness && (
        <>
          <FitnessCard state={fitnessAndWellness} />
          <WellnessCard state={fitnessAndWellness} />
        </>
      )}
      {weight && <WeightCard state={weight} onEnterWeight={onEnterWeight} />}
      {consentPrompt && <HealthDataConsentPrompt prompt={consentPrompt} />}
    </Box>
  );
}
