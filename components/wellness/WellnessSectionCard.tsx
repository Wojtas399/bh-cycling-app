import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import Box from '@/components/Box';
import SheenSurface from '@/components/SheenSurface';
import Text from '@/components/Text';
import WellnessChart from '@/components/wellness/WellnessChart';
import { useAppTheme } from '@/constants/theme';
import { useWellnessReadoutWords } from '@/hooks/wellness/useWellnessReadoutWords';
import type { FitnessRange } from '@/lib/fitness';
import type { LocalDateString } from '@/lib/localDate';
import {
  type WellnessHeld,
  type WellnessHold,
  type WellnessSection,
  type WellnessSectionText,
  formatWellnessSection,
} from '@/lib/wellnessDetails';
import type { WellnessInfoSubject } from '@/lib/wellnessInfo';
import { Ionicons } from '@expo/vector-icons';

const INFO_ICON_SIZE = 22;

export default function WellnessSectionCard({
  section,
  range,
  today,
  held,
  onHold,
  onShowInfo,
}: {
  section: WellnessSection;
  range: FitnessRange;
  today: LocalDateString;
  held: WellnessHeld | null;
  onHold: (hold: WellnessHold | null) => void;
  onShowInfo: (subject: WellnessInfoSubject) => void;
}) {
  const words = useWellnessReadoutWords();
  const text = formatWellnessSection(
    section,
    today,
    words,
    held?.reading ?? null,
  );

  return (
    <SheenSurface padding="base" gap="md">
      <Box flexDirection="row" alignItems="flex-start" gap="sm">
        <Box
          flex={1}
          gap="xs"
          accessible
          accessibilityLabel={text.accessibilityLabel}
        >
          <Text variant="h3">{text.title}</Text>
          {text.latest !== null && (
            <Readout latest={text.latest} average={text.average} />
          )}
        </Box>
        <InfoButton title={text.title} onPress={() => onShowInfo(section)} />
      </Box>
      <WellnessChart
        section={section}
        range={range}
        today={today}
        heldDay={held?.day ?? null}
        onHoldDay={day =>
          onHold(day === null ? null : { section: section.key, day })
        }
      />
    </SheenSurface>
  );
}

function InfoButton({
  title,
  onPress,
}: {
  title: string;
  onPress: () => void;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });
  const theme = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      hitSlop={11}
      accessibilityRole="button"
      accessibilityLabel={t('info.open', { section: title })}
      style={{
        height: theme.textVariants.h3.lineHeight,
        justifyContent: 'center',
      }}
    >
      <Ionicons
        name="information-circle-outline"
        size={INFO_ICON_SIZE}
        color={theme.colors.textSecondary}
      />
    </Pressable>
  );
}

function Readout({
  latest,
  average,
}: {
  latest: NonNullable<WellnessSectionText['latest']>;
  average: string | null;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });

  return (
    <Box gap="xs">
      <Box flexDirection="row" alignItems="baseline" gap="sm">
        <Text variant="h2" style={{ fontVariant: ['tabular-nums'] }}>
          {latest.value}
        </Text>
        <Text variant="body-s-medium" color="textSecondary">
          {latest.date}
        </Text>
      </Box>
      {average !== null && (
        <Text variant="body-s-regular" color="textSecondary">
          {t('average')}{' '}
          <Text
            variant="body-s-medium"
            color="textPrimary"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {average}
          </Text>
        </Text>
      )}
    </Box>
  );
}
