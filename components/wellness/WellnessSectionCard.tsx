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
  onHoldDay,
  onShowInfo,
}: {
  section: WellnessSection;
  range: FitnessRange;
  today: LocalDateString;
  held: WellnessHeld | null;
  onHoldDay: (day: LocalDateString | null) => void;
  onShowInfo: (subject: WellnessInfoSubject) => void;
}) {
  const words = useWellnessReadoutWords();
  const text = formatWellnessSection(
    section,
    today,
    words,
    held?.readings[section.key] ?? null,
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
          <Readout text={text} noData={words.noData} />
        </Box>
        <InfoButton title={text.title} onPress={() => onShowInfo(section)} />
      </Box>
      {text.latest !== null && (
        <WellnessChart
          section={section}
          range={range}
          today={today}
          heldDay={held?.day ?? null}
          onHoldDay={onHoldDay}
        />
      )}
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
  text: { latest, average },
  noData,
}: {
  text: WellnessSectionText;
  noData: string;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });

  if (latest === null) {
    return (
      <Text variant="body-s-regular" color="textSecondary">
        {noData}
      </Text>
    );
  }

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
