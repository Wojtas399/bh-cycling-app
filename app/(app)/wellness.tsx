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
import LandscapeView from '@/components/LandscapeView';
import MessageWithAction from '@/components/MessageWithAction';
import ScreenHeader from '@/components/ScreenHeader';
import Text from '@/components/Text';
import FitnessRangeSelector from '@/components/fitness/FitnessRangeSelector';
import WellnessDetailsSkeleton from '@/components/wellness/WellnessDetailsSkeleton';
import WellnessInfoSheet from '@/components/wellness/WellnessInfoSheet';
import WellnessSectionCard, {
  WellnessSectionLandscape,
} from '@/components/wellness/WellnessSectionCard';
import { useAppTheme } from '@/constants/theme';
import { useAthleteUsesGarmin } from '@/hooks/useAthleteUsesGarmin';
import { useGarminReadGate } from '@/hooks/useGarminReadGate';
import { useGlassHeader } from '@/hooks/useGlassHeader';
import { useIntervalsRefresh } from '@/hooks/useIntervalsRefresh';
import { useLandscapeView } from '@/hooks/useLandscapeView';
import { useToday } from '@/hooks/useToday';
import {
  type WellnessChartAreaState,
  useWellnessDetails,
} from '@/hooks/wellness/useWellnessDetails';
import { useWellnessInfoSheet } from '@/hooks/wellness/useWellnessInfoSheet';
import type { FitnessRange } from '@/lib/fitness';
import type {
  WellnessHeld,
  WellnessHold,
  WellnessSectionKey,
} from '@/lib/wellnessDetails';
import type { WellnessInfoSubject } from '@/lib/wellnessInfo';
import { useRouter } from 'expo-router';

export default function WellnessDetailsScreen() {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });
  const {
    state,
    showsGarminWellness,
    chartArea,
    range,
    setRange,
    held,
    hold,
    refetch,
  } = useWellnessDetails();
  const { refreshing, refresh } = useIntervalsRefresh();
  const infoSheet = useWellnessInfoSheet();
  const landscapeView = useLandscapeView();
  const [expanded, setExpanded] = useState<WellnessSectionKey | null>(null);
  const today = useToday();
  const expandedSection =
    chartArea?.status === 'ready'
      ? (chartArea.sections.find(({ key }) => key === expanded) ?? null)
      : null;
  const router = useRouter();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const header = useGlassHeader('pushed');
  const { usesGarmin } = useAthleteUsesGarmin();
  const creditsGarmin = usesGarmin || showsGarminWellness;
  const keepsRoomForCredit = useGarminReadGate() === 'open';
  const chartShownOrLoading =
    chartArea?.status === 'ready' || chartArea?.status === 'loading';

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
          chartArea ? (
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
        {chartArea && (
          <Box flex={1} gap="base">
            <FitnessRangeSelector range={range} onRangeChange={setRange} />
            <WellnessDetailsBody
              state={chartArea}
              range={range}
              held={held}
              onHold={hold}
              onExpand={key => {
                setExpanded(key);
                landscapeView.open();
              }}
              onRetry={() => void refetch()}
              onShowInfo={infoSheet.open}
            />
          </Box>
        )}
      </ScrollView>
      <ScreenHeader title={t('title')} onLayout={header.onLayout}>
        {(creditsGarmin || keepsRoomForCredit) && chartShownOrLoading && (
          <GarminAttributionLine
            textAlign="center"
            paddingHorizontal="lg"
            paddingBottom="sm"
            opacity={creditsGarmin ? 1 : 0}
            accessibilityElementsHidden={!creditsGarmin}
            importantForAccessibility={
              creditsGarmin ? 'auto' : 'no-hide-descendants'
            }
          >
            {t('garminAttribution')}
          </GarminAttributionLine>
        )}
        <IntervalsReconnectBanner />
      </ScreenHeader>
      <LandscapeView
        landscapeView={landscapeView}
        title={expanded === null ? '' : t(`sections.${expanded}`)}
        controls={
          <FitnessRangeSelector range={range} onRangeChange={setRange} />
        }
      >
        {expandedSection ? (
          <WellnessSectionLandscape
            section={expandedSection}
            range={range}
            today={today}
            held={held?.section === expandedSection.key ? held : null}
            onHold={hold}
          />
        ) : (
          <Text
            variant="body-l-regular"
            color="textSecondary"
            textAlign="center"
            padding="lg"
          >
            {t('error')}
          </Text>
        )}
      </LandscapeView>
      <WellnessInfoSheet sheet={infoSheet} />
    </Box>
  );
}

function WellnessDetailsBody({
  state,
  range,
  held,
  onHold,
  onExpand,
  onRetry,
  onShowInfo,
}: {
  state: WellnessChartAreaState;
  range: FitnessRange;
  held: WellnessHeld | null;
  onHold: (hold: WellnessHold | null) => void;
  onExpand: (section: WellnessSectionKey) => void;
  onRetry: () => void;
  onShowInfo: (subject: WellnessInfoSubject) => void;
}) {
  const [arrivesAfterSkeleton] = useState(() => state.status !== 'ready');
  const { t } = useTranslation();
  const today = useToday();

  switch (state.status) {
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
        <ContentArrival afterSkeleton={arrivesAfterSkeleton}>
          <Box gap="md">
            {state.sections.map(section => (
              <WellnessSectionCard
                key={section.key}
                section={section}
                range={range}
                today={today}
                held={held?.section === section.key ? held : null}
                onHold={onHold}
                onExpand={() => onExpand(section.key)}
                onShowInfo={onShowInfo}
              />
            ))}
          </Box>
        </ContentArrival>
      );
  }
}
