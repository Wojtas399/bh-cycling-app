import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import Box from '@/components/Box';
import SheenSurface from '@/components/SheenSurface';
import SkeletonBar from '@/components/SkeletonBar';
import Text from '@/components/Text';
import WeightSparkline from '@/components/weight/WeightSparkline';
import type { ShownWeightCardState } from '@/hooks/home/useWeightCard';
import { useRelativeDayLabels } from '@/hooks/useRelativeDayLabels';
import { useToday } from '@/hooks/useToday';
import { formatRelativeDay } from '@/lib/relativeDay';
import { type WeightTrend, formatWeight } from '@/lib/weight';
import { useRouter } from 'expo-router';

export default function WeightCard({ state }: { state: ShownWeightCardState }) {
  const { t } = useTranslation();
  const today = useToday();
  const dateLabels = useRelativeDayLabels();

  switch (state.status) {
    case 'loading':
      return (
        <Card loadingLabel={t('weight.loading')}>
          <SkeletonBar width={88} height={24} marginVertical={4} />
          <Box marginTop="md">
            <SkeletonBar width="100%" height={48} />
          </Box>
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
      const date = formatRelativeDay(state.latest.date, today, dateLabels);

      return (
        <OpensWeightScreen label={t('home.weight.cardLabel', { weight, date })}>
          <Text variant="h2" style={{ fontVariant: ['tabular-nums'] }}>
            {weight}
          </Text>
          {state.trend && <RecentTrend trend={state.trend} />}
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
          color="textMuted"
          textAlign="center"
          marginTop="base"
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

function RecentTrend({ trend }: { trend: WeightTrend }) {
  const { t } = useTranslation(undefined, { keyPrefix: 'home.weight' });

  return (
    <Box marginTop="md">
      <WeightSparkline points={trend.points} />
      <Box flexDirection="row" justifyContent="space-between" marginTop="sm">
        <Text variant="body-xs-regular" color="textTertiary">
          {t('recentRange')}
        </Text>
        <Text
          variant="body-xs-regular"
          color="textTertiary"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {t('recentAverage', { weight: formatWeight(trend.average) })}
        </Text>
      </Box>
    </Box>
  );
}
