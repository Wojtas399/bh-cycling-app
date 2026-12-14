import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import SheenSurface from '@/components/SheenSurface';
import Text from '@/components/Text';
import SleepChart from '@/components/wellness/SleepChart';
import { useWellnessReadoutWords } from '@/hooks/wellness/useWellnessReadoutWords';
import type { FitnessRange } from '@/lib/fitness';
import type { LocalDateString } from '@/lib/localDate';
import {
  type WellnessSection,
  type WellnessSectionText,
  formatWellnessSection,
} from '@/lib/wellnessDetails';

export default function WellnessSectionCard({
  section,
  range,
  today,
}: {
  section: WellnessSection;
  range: FitnessRange;
  today: LocalDateString;
}) {
  const words = useWellnessReadoutWords();
  const text = formatWellnessSection(section, today, words);

  return (
    <SheenSurface padding="base" gap="md">
      <Box gap="xs" accessible accessibilityLabel={text.accessibilityLabel}>
        <Text variant="h3">{text.title}</Text>
        <Readout text={text} noData={words.noData} />
      </Box>
      {text.latest !== null && (
        <SleepChart
          nights={section.days}
          average={section.average}
          range={range}
          today={today}
        />
      )}
    </SheenSurface>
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
