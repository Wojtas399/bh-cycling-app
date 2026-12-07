import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Box from '@/components/Box';
import HealthDataConsentPrompt from '@/components/HealthDataConsentPrompt';
import IntervalsConnectPrompt from '@/components/IntervalsConnectPrompt';
import IntervalsReconnectBanner from '@/components/IntervalsReconnectBanner';
import MessageWithAction from '@/components/MessageWithAction';
import ScreenHeader from '@/components/ScreenHeader';
import Text from '@/components/Text';
import FitnessRangeSelector from '@/components/fitness/FitnessRangeSelector';
import WeightChart from '@/components/weight/WeightChart';
import WeightChartSkeleton from '@/components/weight/WeightChartSkeleton';
import WeightReadout from '@/components/weight/WeightReadout';
import { useAppTheme } from '@/constants/theme';
import { useGlassHeader } from '@/hooks/useGlassHeader';
import { useIntervalsRefresh } from '@/hooks/useIntervalsRefresh';
import { useToday } from '@/hooks/useToday';
import {
  type WeightChartState,
  useWeightChart,
} from '@/hooks/weight/useWeightChart';
import type { FitnessRange } from '@/lib/fitness';
import {
  type WeightMeasurement,
  formatWeight,
  formatWeightChange,
  formatWeightDate,
  weightReadout,
} from '@/lib/weight';

export default function WeightChartScreen() {
  const { t } = useTranslation(undefined, { keyPrefix: 'weight.chart' });
  const { state, range, setRange, refetch } = useWeightChart();
  const { refreshing, refresh } = useIntervalsRefresh();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const header = useGlassHeader('pushed');
  const showsChartArea =
    state.status !== 'notConnected' && state.status !== 'off';

  return (
    <Box flex={1} backgroundColor="bgPrimary">
      <ScrollView
        {...header.scrollViewProps}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: theme.spacing.lg,
          paddingTop: header.scrollInsetTop + theme.spacing.sm,
          paddingBottom: insets.bottom + theme.spacing.xl,
        }}
        refreshControl={
          showsChartArea ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={theme.colors.textSecondary}
              progressViewOffset={header.scrollInsetTop}
            />
          ) : undefined
        }
      >
        {state.status === 'notConnected' && <IntervalsConnectPrompt />}
        {state.status === 'off' && <Message>{t('off')}</Message>}
        {showsChartArea && (
          <Box flex={1} gap="base">
            <FitnessRangeSelector range={range} onRangeChange={setRange} />
            <WeightChartBody
              state={state}
              range={range}
              onRetry={() => void refetch()}
            />
          </Box>
        )}
      </ScrollView>
      <ScreenHeader title={t('title')} onLayout={header.onLayout}>
        <IntervalsReconnectBanner />
      </ScreenHeader>
    </Box>
  );
}

function WeightChartBody({
  state,
  range,
  onRetry,
}: {
  state: Exclude<WeightChartState, { status: 'notConnected' | 'off' }>;
  range: FitnessRange;
  onRetry: () => void;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'weight.chart' });

  switch (state.status) {
    case 'loading':
      return <WeightChartSkeleton />;
    case 'needsScope':
      return <HealthDataConsentPrompt prompt={state.prompt} />;
    case 'error':
      return (
        <MessageWithAction
          message={t('error')}
          actionLabel={t('retry')}
          onAction={onRetry}
        />
      );
    case 'empty':
      return <Message>{t('empty')}</Message>;
    case 'ready':
      return (
        <WeightChartContent
          measurements={state.measurements}
          change={state.change}
          range={range}
        />
      );
  }
}

function WeightChartContent({
  measurements,
  change,
  range,
}: {
  measurements: WeightMeasurement[];
  change: number | null;
  range: FitnessRange;
}) {
  const { t } = useTranslation();
  const today = useToday();
  const [touched, setTouched] = useState<number | null>(null);
  const shown = weightReadout(measurements, touched);

  return (
    <Box flex={1} gap="base">
      <WeightReadout
        date={formatWeightDate(shown.date, today, {
          today: t('weight.chart.today'),
          yesterday: t('weight.chart.yesterday'),
          monthsShort: t('note.monthsShort', { returnObjects: true }),
        })}
        weight={formatWeight(shown.kilograms)}
        change={change === null ? null : formatWeightChange(change)}
      />
      <WeightChart
        measurements={measurements}
        range={range}
        today={today}
        onTouchMeasurement={setTouched}
      />
    </Box>
  );
}

function Message({ children }: { children: string }) {
  return (
    <Text
      variant="body-l-regular"
      color="textSecondary"
      textAlign="center"
      padding="lg"
    >
      {children}
    </Text>
  );
}
