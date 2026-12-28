import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Box from '@/components/Box';
import ContentArrival from '@/components/ContentArrival';
import HealthDataConsentPrompt from '@/components/HealthDataConsentPrompt';
import IntervalsConnectPrompt from '@/components/IntervalsConnectPrompt';
import IntervalsReconnectBanner from '@/components/IntervalsReconnectBanner';
import MessageWithAction from '@/components/MessageWithAction';
import {
  RangeChartLandscapeView,
  landscapeViewAction,
} from '@/components/RangeChart';
import ScreenHeader, {
  type ScreenHeaderAction,
} from '@/components/ScreenHeader';
import Text from '@/components/Text';
import FitnessRangeSelector from '@/components/fitness/FitnessRangeSelector';
import WeightChart from '@/components/weight/WeightChart';
import WeightChartSkeleton from '@/components/weight/WeightChartSkeleton';
import WeightEntrySheet from '@/components/weight/WeightEntrySheet';
import WeightReadout from '@/components/weight/WeightReadout';
import { useAppTheme } from '@/constants/theme';
import { useGlassHeader } from '@/hooks/useGlassHeader';
import { useIntervalsRefresh } from '@/hooks/useIntervalsRefresh';
import { useLandscapeView } from '@/hooks/useLandscapeView';
import { useRelativeDayLabels } from '@/hooks/useRelativeDayLabels';
import { useToday } from '@/hooks/useToday';
import {
  type WeightChartState,
  useWeightChart,
} from '@/hooks/weight/useWeightChart';
import { useWeightEntry } from '@/hooks/weight/useWeightEntry';
import type { FitnessRange } from '@/lib/fitness';
import type { Kilograms } from '@/lib/intervalsApi';
import {
  type WeightMeasurement,
  formatWeightReadout,
  weightReadout,
} from '@/lib/weight';

export default function WeightChartScreen() {
  const { t } = useTranslation(undefined, { keyPrefix: 'weight.chart' });
  const { t: tCommon } = useTranslation();
  const { t: tEntry } = useTranslation(undefined, {
    keyPrefix: 'weight.entry',
  });
  const entry = useWeightEntry();
  const { state, showsChartArea, onEnterWeight, range, setRange, refetch } =
    useWeightChart(entry.open);
  const landscapeView = useLandscapeView();
  const enterWeightAction: ScreenHeaderAction[] = onEnterWeight
    ? [{ icon: 'add', label: tEntry('add'), onPress: onEnterWeight }]
    : [];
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
          paddingHorizontal: theme.spacing.md,
          paddingTop: header.scrollInsetTop + theme.spacing.md,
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
              onEnterWeight={onEnterWeight}
            />
          </Box>
        )}
      </ScrollView>
      <ScreenHeader
        title={t('title')}
        actions={[
          ...landscapeViewAction({
            chart: state,
            landscapeView,
            label: tCommon('landscapeView.open'),
          }),
          ...enterWeightAction,
        ]}
        onLayout={header.onLayout}
      >
        <IntervalsReconnectBanner />
      </ScreenHeader>
      <RangeChartLandscapeView
        chart={state}
        range={range}
        onRangeChange={setRange}
        landscapeView={landscapeView}
        title={t('title')}
        lapsedMessage={t('error')}
      >
        {chart => (
          <WeightChartBody
            state={chart}
            range={range}
            onRetry={() => void refetch()}
            onEnterWeight={null}
          />
        )}
      </RangeChartLandscapeView>
      <WeightEntrySheet entry={entry} />
    </Box>
  );
}

function WeightChartBody({
  state,
  range,
  onRetry,
  onEnterWeight,
}: {
  state: WeightChartState;
  range: FitnessRange;
  onRetry: () => void;
  onEnterWeight: (() => void) | null;
}) {
  const [arrivesAfterSkeleton] = useState(() => state.status !== 'ready');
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
      return onEnterWeight ? (
        <MessageWithAction
          message={t('weight.chart.empty')}
          actionLabel={t('weight.entry.addMeasurement')}
          onAction={onEnterWeight}
        />
      ) : (
        <Message>{t('weight.chart.empty')}</Message>
      );
    case 'ready':
      return (
        <ContentArrival afterSkeleton={arrivesAfterSkeleton} fill>
          <WeightChartContent
            measurements={state.measurements}
            average={state.average}
            range={range}
          />
        </ContentArrival>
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
  const dateLabels = useRelativeDayLabels();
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
