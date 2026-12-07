import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import HealthDataConsentPrompt from '@/components/HealthDataConsentPrompt';
import SheenSurface from '@/components/SheenSurface';
import SkeletonBar from '@/components/SkeletonBar';
import Text from '@/components/Text';
import type { WeightCardState } from '@/hooks/home/useWeightCard';
import { useToday } from '@/hooks/useToday';
import { formatWeight, formatWeightDate } from '@/lib/weight';

export default function WeightCard({ state }: { state: WeightCardState }) {
  const { t } = useTranslation();
  const today = useToday();

  switch (state.status) {
    case 'hidden':
      return null;
    case 'needsScope':
      return <HealthDataConsentPrompt prompt={state.prompt} />;
    case 'loading':
      return (
        <Card loadingLabel={t('home.weight.loading')}>
          <ValueDateRow>
            <SkeletonBar width={88} height={24} marginVertical={4} />
            <SkeletonBar width={48} height={14} marginVertical={3} />
          </ValueDateRow>
        </Card>
      );
    case 'empty':
      return (
        <Card>
          <Text variant="body-s-regular" color="textSecondary">
            {t('home.weight.empty')}
          </Text>
        </Card>
      );
    case 'ready':
      return (
        <Card>
          <ValueDateRow>
            <Text variant="h2" style={{ fontVariant: ['tabular-nums'] }}>
              {formatWeight(state.latest.kilograms)}
            </Text>
            <Text variant="body-s-regular" color="textSecondary">
              {formatWeightDate(state.latest.date, today, {
                today: t('home.weight.today'),
                yesterday: t('home.weight.yesterday'),
                monthsShort: t('note.monthsShort', { returnObjects: true }),
              })}
            </Text>
          </ValueDateRow>
        </Card>
      );
  }
}

function Card({
  loadingLabel,
  children,
}: {
  loadingLabel?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();

  return (
    <SheenSurface
      padding="base"
      accessible={loadingLabel !== undefined}
      accessibilityLabel={loadingLabel}
      accessibilityState={loadingLabel ? { busy: true } : undefined}
    >
      <Text variant="h3" marginBottom="xs">
        {t('home.weight.title')}
      </Text>
      {children}
    </SheenSurface>
  );
}

function ValueDateRow({ children }: { children: ReactNode }) {
  return (
    <Box
      flexDirection="row"
      justifyContent="space-between"
      alignItems="center"
      paddingVertical="sm"
    >
      {children}
    </Box>
  );
}
