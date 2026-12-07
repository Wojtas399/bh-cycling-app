import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import Box from '@/components/Box';
import HealthDataConsentPrompt from '@/components/HealthDataConsentPrompt';
import SheenSurface from '@/components/SheenSurface';
import SkeletonBar from '@/components/SkeletonBar';
import Text from '@/components/Text';
import type { WeightCardState } from '@/hooks/home/useWeightCard';
import { useToday } from '@/hooks/useToday';
import { formatWeight, formatWeightDate } from '@/lib/weight';
import { useRouter } from 'expo-router';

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
        <OpensWeightScreen label={t('home.weight.cardLabelEmpty')}>
          <Text variant="body-s-regular" color="textSecondary">
            {t('home.weight.empty')}
          </Text>
        </OpensWeightScreen>
      );
    case 'ready': {
      const weight = formatWeight(state.latest.kilograms);
      const date = formatWeightDate(state.latest.date, today, {
        today: t('home.weight.today'),
        yesterday: t('home.weight.yesterday'),
        monthsShort: t('note.monthsShort', { returnObjects: true }),
      });

      return (
        <OpensWeightScreen label={t('home.weight.cardLabel', { weight, date })}>
          <ValueDateRow>
            <Text variant="h2" style={{ fontVariant: ['tabular-nums'] }}>
              {weight}
            </Text>
            <Text variant="body-s-regular" color="textSecondary">
              {date}
            </Text>
          </ValueDateRow>
        </OpensWeightScreen>
      );
    }
  }
}

function OpensWeightScreen({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Pressable
      onPress={() => router.push('/weight')}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <Card>
        {children}
        <Text
          variant="body-xs-medium"
          color="textSecondary"
          textAlign="center"
          marginTop="sm"
        >
          {t('home.weight.seeMore')}
        </Text>
      </Card>
    </Pressable>
  );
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
