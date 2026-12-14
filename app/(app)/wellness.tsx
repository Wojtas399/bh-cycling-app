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
import WellnessDetailsSkeleton from '@/components/wellness/WellnessDetailsSkeleton';
import WellnessInfoSheet from '@/components/wellness/WellnessInfoSheet';
import WellnessSectionCard from '@/components/wellness/WellnessSectionCard';
import { useAppTheme } from '@/constants/theme';
import { useGlassHeader } from '@/hooks/useGlassHeader';
import { useIntervalsRefresh } from '@/hooks/useIntervalsRefresh';
import { useToday } from '@/hooks/useToday';
import {
  type WellnessDetailsState,
  useWellnessDetails,
} from '@/hooks/wellness/useWellnessDetails';
import { useWellnessInfoSheet } from '@/hooks/wellness/useWellnessInfoSheet';
import type { FitnessRange } from '@/lib/fitness';
import type { LocalDateString } from '@/lib/localDate';
import type { WellnessHeld } from '@/lib/wellnessDetails';
import type { WellnessInfoSubject } from '@/lib/wellnessInfo';
import { useRouter } from 'expo-router';

export default function WellnessDetailsScreen() {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });
  const { state, showsChartArea, range, setRange, held, holdDay, refetch } =
    useWellnessDetails();
  const { refreshing, refresh } = useIntervalsRefresh();
  const infoSheet = useWellnessInfoSheet();
  const router = useRouter();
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
        {state.status === 'off' && (
          <MessageWithAction
            message={t('off')}
            actionLabel={t('openSettings')}
            onAction={() => router.push('/(app)/(tabs)/settings')}
          />
        )}
        {showsChartArea && (
          <Box flex={1} gap="base">
            <FitnessRangeSelector range={range} onRangeChange={setRange} />
            <WellnessDetailsBody
              state={state}
              range={range}
              held={held}
              onHoldDay={holdDay}
              onRetry={() => void refetch()}
              onShowInfo={infoSheet.open}
            />
          </Box>
        )}
      </ScrollView>
      <ScreenHeader title={t('title')} onLayout={header.onLayout}>
        <IntervalsReconnectBanner />
      </ScreenHeader>
      <WellnessInfoSheet sheet={infoSheet} />
    </Box>
  );
}

function WellnessDetailsBody({
  state,
  range,
  held,
  onHoldDay,
  onRetry,
  onShowInfo,
}: {
  state: WellnessDetailsState;
  range: FitnessRange;
  held: WellnessHeld | null;
  onHoldDay: (day: LocalDateString | null) => void;
  onRetry: () => void;
  onShowInfo: (subject: WellnessInfoSubject) => void;
}) {
  const { t } = useTranslation();
  const today = useToday();

  switch (state.status) {
    case 'notConnected':
    case 'off':
      return null;
    case 'loading':
      return <WellnessDetailsSkeleton />;
    case 'needsScope':
      return <HealthDataConsentPrompt prompt={state.prompt} />;
    case 'error':
      return (
        <MessageWithAction
          message={t('wellnessDetails.error')}
          actionLabel={t('common.retry')}
          onAction={onRetry}
        />
      );
    case 'empty':
      return (
        <Text
          variant="body-l-regular"
          color="textSecondary"
          textAlign="center"
          padding="lg"
        >
          {t('wellnessDetails.empty')}
        </Text>
      );
    case 'ready':
      return (
        <Box gap="md">
          {state.sections.map(section => (
            <WellnessSectionCard
              key={section.key}
              section={section}
              range={range}
              today={today}
              held={held}
              onHoldDay={onHoldDay}
              onShowInfo={onShowInfo}
            />
          ))}
        </Box>
      );
  }
}
