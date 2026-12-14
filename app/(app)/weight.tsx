import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Box from '@/components/Box';
import HealthDataConsentPrompt from '@/components/HealthDataConsentPrompt';
import IntervalsConnectPrompt from '@/components/IntervalsConnectPrompt';
import IntervalsReconnectBanner from '@/components/IntervalsReconnectBanner';
import LandscapeView, {
  ExpandToLandscapeButton,
  useLandscapeView,
} from '@/components/LandscapeView';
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
import { useWeightDateLabels } from '@/hooks/weight/useWeightDateLabels';
import type { FitnessRange } from '@/lib/fitness';
import type { Kilograms } from '@/lib/intervalsApi';
import { offersLandscapeView } from '@/lib/landscapeView';
import {
  type WeightMeasurement,
  formatWeightReadout,
  weightReadout,
} from '@/lib/weight';

export default function WeightChartScreen() {
  const { t } = useTranslation(undefined, { keyPrefix: 'weight.chart' });
  const { state, showsChartArea, range, setRange, refetch } = useWeightChart();
  const landscapeView = useLandscapeView();
  const { refreshing, refresh } = useIntervalsRefresh();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const header = useGlassHeader('pushed');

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
            <Box flexDirection="row" alignItems="center" gap="base">
              <Box flex={1}>
                <FitnessRangeSelector range={range} onRangeChange={setRange} />
              </Box>
              {offersLandscapeView(state) && (
                <ExpandToLandscapeButton onPress={landscapeView.open} />
              )}
            </Box>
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
      <LandscapeView
        isOpen={landscapeView.isOpen}
        onClose={landscapeView.close}
        title={t('title')}
        controls={
          <FitnessRangeSelector range={range} onRangeChange={setRange} />
        }
      >
        <WeightLandscapeBody
          state={state}
          range={range}
          onRetry={() => void refetch()}
        />
      </LandscapeView>
    </Box>
  );
}

function WeightLandscapeBody({
  state,
  range,
  onRetry,
}: {
  state: WeightChartState;
  range: FitnessRange;
  onRetry: () => void;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'weight.chart' });

  return state.status === 'notConnected' || state.status === 'off' ? (
    <Message>{t('error')}</Message>
  ) : (
    <WeightChartBody state={state} range={range} onRetry={onRetry} />
  );
}

function WeightChartBody({
  state,
  range,
  onRetry,
}: {
  state: WeightChartState;
  range: FitnessRange;
  onRetry: () => void;
}) {
  const { t } = useTranslation();

  switch (state.status) {
    case 'notConnected':
    case 'off':
      return null;
    case 'loading':
      return <WeightChartSkeleton />;
    case 'needsScope':
      return <HealthDataConsentPrompt prompt={state.prompt} />;
    case 'error':
      return (
        <MessageWithAction
          message={t('weight.chart.error')}
          actionLabel={t('common.retry')}
          onAction={onRetry}
        />
      );
    case 'empty':
      return <Message>{t('weight.chart.empty')}</Message>;
    case 'ready':
      return (
        <WeightChartContent
          measurements={state.measurements}
          average={state.average}
          range={range}
        />
      );
  }
}

function WeightChartContent({
  measurements,
  average,
  range,
}: {
  measurements: WeightMeasurement[];
  average: Kilograms | null;
  range: FitnessRange;
}) {
  const today = useToday();
  const dateLabels = useWeightDateLabels();
  const [touched, setTouched] = useState<number | null>(null);
  const readout = formatWeightReadout(
    weightReadout(measurements, touched),
    average,
    today,
    dateLabels,
  );

  return (
    <Box flex={1} gap="base">
      <WeightReadout readout={readout} />
      <WeightChart
        measurements={measurements}
        average={average}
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
