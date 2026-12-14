import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import Box from '@/components/Box';
import Button from '@/components/Button';
import GlassControl from '@/components/GlassControl';
import SheenSurface from '@/components/SheenSurface';
import SkeletonBar from '@/components/SkeletonBar';
import Text from '@/components/Text';
import WeightSparkline from '@/components/weight/WeightSparkline';
import { useAppTheme } from '@/constants/theme';
import type { ShownWeightCardState } from '@/hooks/home/useWeightCard';
import { useToday } from '@/hooks/useToday';
import { useWeightDateLabels } from '@/hooks/weight/useWeightDateLabels';
import { type WeightTrend, formatWeight, formatWeightDate } from '@/lib/weight';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const ADD_BUTTON_SIZE = 36;
const ADD_ICON_SIZE = 20;

export default function WeightCard({
  state,
  onEnterWeight,
}: {
  state: ShownWeightCardState;
  onEnterWeight: (() => void) | null;
}) {
  const { t } = useTranslation();
  const today = useToday();
  const dateLabels = useWeightDateLabels();

  switch (state.status) {
    case 'loading':
      return (
        <LoadingCard label={t('weight.loading')}>
          <SkeletonBar width={88} height={24} marginVertical={4} />
          <Box marginTop="md">
            <SkeletonBar width="100%" height={48} />
          </Box>
        </LoadingCard>
      );
    case 'empty':
      return (
        <OpensWeightScreen
          label={t('home.weight.cardLabelEmpty')}
          entry={
            onEnterWeight && (
              <Box paddingHorizontal="base" paddingBottom="base">
                <Button
                  variant="secondary"
                  placement="content"
                  onPress={onEnterWeight}
                >
                  <Text variant="body-l-semibold">
                    {t('weight.entry.addMeasurement')}
                  </Text>
                </Button>
              </Box>
            )
          }
        >
          <Text variant="body-s-regular" color="textSecondary">
            {t('home.weight.empty')}
          </Text>
        </OpensWeightScreen>
      );
    case 'ready': {
      const weight = formatWeight(state.latest.kilograms);
      const date = formatWeightDate(state.latest.date, today, dateLabels);

      return (
        <OpensWeightScreen
          label={t('home.weight.cardLabel', { weight, date })}
          entry={onEnterWeight && <AddWeightButton onPress={onEnterWeight} />}
        >
          <Text variant="h2" style={{ fontVariant: ['tabular-nums'] }}>
            {weight}
          </Text>
          {state.trend && <RecentTrend trend={state.trend} />}
          <SeeMore />
        </OpensWeightScreen>
      );
    }
  }
}

function OpensWeightScreen({
  label,
  entry,
  children,
}: {
  label: string;
  entry: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const theme = useAppTheme();

  return (
    <SheenSurface>
      <Pressable
        onPress={() => router.push('/weight')}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => ({
          padding: theme.spacing.base,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <CardTitle />
        {children}
      </Pressable>
      {entry}
    </SheenSurface>
  );
}

function SeeMore() {
  const { t } = useTranslation();

  return (
    <Text
      variant="body-xs-medium"
      color="textMuted"
      textAlign="center"
      marginTop="base"
    >
      {t('home.weight.seeMore')}
    </Text>
  );
}

function AddWeightButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const theme = useAppTheme();

  return (
    <Box position="absolute" top={theme.spacing.md} right={theme.spacing.md}>
      <GlassControl
        placement="content"
        onPress={onPress}
        hitSlop={4}
        accessibilityLabel={t('weight.entry.add')}
        surfaceStyle={{
          width: ADD_BUTTON_SIZE,
          height: ADD_BUTTON_SIZE,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons
          name="add"
          size={ADD_ICON_SIZE}
          color={theme.colors.textPrimary}
        />
      </GlassControl>
    </Box>
  );
}

function LoadingCard({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <SheenSurface
      padding="base"
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
    >
      <CardTitle />
      {children}
    </SheenSurface>
  );
}

function CardTitle() {
  const { t } = useTranslation();

  return (
    <Text variant="h3" marginBottom="xs">
      {t('home.weight.title')}
    </Text>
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
