import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Box from '@/components/Box';
import ContentArrival from '@/components/ContentArrival';
import GarminAttributionLine from '@/components/GarminAttributionLine';
import HealthDataConsentPrompt from '@/components/HealthDataConsentPrompt';
import IntervalsConnectPrompt from '@/components/IntervalsConnectPrompt';
import IntervalsReconnectBanner from '@/components/IntervalsReconnectBanner';
import MessageWithAction from '@/components/MessageWithAction';
import {
  RangeChartLandscapeView,
  landscapeViewAction,
} from '@/components/RangeChart';
import ScreenHeader from '@/components/ScreenHeader';
import Text from '@/components/Text';
import FitnessChart from '@/components/fitness/FitnessChart';
import FitnessChartSkeleton from '@/components/fitness/FitnessChartSkeleton';
import FitnessRangeSelector from '@/components/fitness/FitnessRangeSelector';
import FitnessReadout from '@/components/fitness/FitnessReadout';
import { useAppTheme } from '@/constants/theme';
import {
  type FitnessChartState,
  useFitnessChart,
} from '@/hooks/fitness/useFitnessChart';
import { useFitnessLabels } from '@/hooks/fitness/useFitnessLabels';
import { useAthleteUsesGarmin } from '@/hooks/useAthleteUsesGarmin';
import { useGlassHeader } from '@/hooks/useGlassHeader';
import { useIntervalsRefresh } from '@/hooks/useIntervalsRefresh';
import { useLandscapeView } from '@/hooks/useLandscapeView';
import { useStableSelect } from '@/hooks/useStableSelect';
import {
  DEFAULT_FITNESS_RANGE,
  type FitnessDay,
  type FitnessRange,
  fitnessReadoutDay,
  formatFitnessReadout,
  sliceFitnessRange,
} from '@/lib/fitness';

export default function FitnessChartScreen() {
  const { t } = useTranslation(undefined, { keyPrefix: 'fitness.chart' });
  const { t: tCommon } = useTranslation();
  const { state, refetch } = useFitnessChart();
  const { usesGarmin } = useAthleteUsesGarmin();
  const { refreshing, refresh } = useIntervalsRefresh();
  const [range, setRange] = useState<FitnessRange>(DEFAULT_FITNESS_RANGE);
  const landscapeView = useLandscapeView();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const header = useGlassHeader('pushed');
  const chartShownOrLoading =
    state.status === 'ready' || state.status === 'loading';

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
          state.status === 'notConnected' ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={theme.colors.textSecondary}
              progressViewOffset={header.scrollInsetTop}
            />
          )
        }
      >
        {state.status === 'notConnected' ? (
          <IntervalsConnectPrompt />
        ) : (
          <Box flex={1} gap="base">
            <FitnessRangeSelector range={range} onRangeChange={setRange} />
            <FitnessChartBody
              state={state}
              range={range}
              onRetry={() => void refetch()}
            />
          </Box>
        )}
      </ScrollView>
      <ScreenHeader
        title={t('title')}
        actions={landscapeViewAction({
          chart: state,
          landscapeView,
          label: tCommon('landscapeView.open'),
        })}
        onLayout={header.onLayout}
      >
        {usesGarmin && chartShownOrLoading && (
          <GarminAttributionLine
            textAlign="center"
            paddingHorizontal="lg"
            paddingBottom="sm"
          >
            {tCommon('fitness.garminAttribution')}
          </GarminAttributionLine>
        )}
        <IntervalsReconnectBanner />
      </ScreenHeader>
      <RangeChartLandscapeView
        chart={state}
        range={range}
        onRangeChange={setRange}
        landscapeView={landscapeView}
        title={t('landscapeTitle')}
        lapsedMessage={t('error')}
      >
        {chart => (
          <FitnessChartBody
            state={chart}
            range={range}
            onRetry={() => void refetch()}
          />
        )}
      </RangeChartLandscapeView>
    </Box>
  );
}

function FitnessChartBody({
  state,
  range,
  onRetry,
}: {
  state: Exclude<FitnessChartState, { status: 'notConnected' }>;
  range: FitnessRange;
  onRetry: () => void;
}) {
  const [arrivesAfterSkeleton] = useState(() => state.status !== 'ready');
  const { t } = useTranslation(undefined, { keyPrefix: 'fitness.chart' });

  switch (state.status) {
    case 'loading':
      return <FitnessChartSkeleton />;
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
        <ContentArrival afterSkeleton={arrivesAfterSkeleton} fill>
          <FitnessChartContent days={state.days} range={range} />
        </ContentArrival>
      );
  }
}

function FitnessChartContent({
  days,
  range,
}: {
  days: FitnessDay[];
  range: FitnessRange;
}) {
  const labels = useFitnessLabels();
  const [touched, setTouched] = useState<number | null>(null);
  const shown = useStableSelect(sliceFitnessRange, days, range);
  const todayAtEndOfLoadedYear = days[days.length - 1];
  const day = fitnessReadoutDay(shown, touched, todayAtEndOfLoadedYear);
  const readout = formatFitnessReadout(
    day,
    todayAtEndOfLoadedYear.date,
    labels,
  );

  return (
    <Box flex={1} gap="base">
      <FitnessReadout readout={readout} />
      <FitnessChart days={shown} range={range} onTouchDay={setTouched} />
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
