import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import Box from '@/components/Box';
import { ExpandToLandscapeButton } from '@/components/LandscapeView';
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

interface SectionProps {
  section: WellnessSection;
  range: FitnessRange;
  today: LocalDateString;
  held: WellnessHeld | null;
  onHold: (hold: WellnessHold | null) => void;
}

export default function WellnessSectionCard({
  onExpand,
  onShowInfo,
  ...props
}: SectionProps & {
  onExpand: () => void;
  onShowInfo: (subject: WellnessInfoSubject) => void;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });
  const theme = useAppTheme();
  const text = useSectionText(props);
  const { section } = props;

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
        <Box
          flexDirection="row"
          alignItems="center"
          gap="base"
          style={{ height: theme.textVariants.h3.lineHeight }}
        >
          {section.latest !== null && (
            <ExpandToLandscapeButton
              label={t('expand', { section: text.title })}
              onPress={onExpand}
            />
          )}
          <InfoButton title={text.title} onPress={() => onShowInfo(section)} />
        </Box>
      </Box>
      <SectionChart {...props} />
    </SheenSurface>
  );
}

export function WellnessSectionLandscape(props: SectionProps) {
  const text = useSectionText(props);

  return (
    <Box flex={1} gap="base">
      {text.latest !== null && (
        <Box accessible accessibilityLabel={text.accessibilityLabel}>
          <Readout latest={text.latest} average={text.average} />
        </Box>
      )}
      <SectionChart {...props} fillsHeight />
    </Box>
  );
}

function useSectionText({ section, today, held }: SectionProps) {
  const words = useWellnessReadoutWords();

  return formatWellnessSection(section, today, words, held?.reading ?? null);
}

function SectionChart({
  section,
  range,
  today,
  held,
  onHold,
  fillsHeight,
}: SectionProps & { fillsHeight?: boolean }) {
  return (
    <WellnessChart
      section={section}
      range={range}
      today={today}
      heldDay={held?.day ?? null}
      onHoldDay={day =>
        onHold(day === null ? null : { section: section.key, day })
      }
      fillsHeight={fillsHeight}
    />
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
