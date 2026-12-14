import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import SheenSurface from '@/components/SheenSurface';
import SkeletonBar from '@/components/SkeletonBar';

const SKELETON_CHART_HEIGHT = 160;
const SKELETON_SECTIONS = [
  'readiness',
  'sleep',
  'sleepScore',
  'hrv',
  'restingHr',
] as const;

export default function WellnessDetailsSkeleton() {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });

  return (
    <Box
      gap="md"
      accessible
      accessibilityLabel={t('loading')}
      accessibilityState={{ busy: true }}
    >
      {SKELETON_SECTIONS.map(key => (
        <SheenSurface key={key} padding="base" gap="md">
          <Box gap="xs">
            <SkeletonBar width={48} height={18} marginVertical={2} />
            <SkeletonBar width={96} height={24} marginVertical={4} />
            <SkeletonBar width={140} height={14} marginVertical={3} />
          </Box>
          <SkeletonBar width="100%" height={SKELETON_CHART_HEIGHT} />
        </SheenSurface>
      ))}
    </Box>
  );
}
