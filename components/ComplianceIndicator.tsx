import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import Text from '@/components/Text';
import type { AppTheme } from '@/constants/theme';
import { type ComplianceBand, shownCompliance } from '@/lib/compliance';

export type ComplianceIndicatorSize = 'tile' | 'row' | 'details';

const BAND_COLORS: Record<ComplianceBand, keyof AppTheme['colors']> = {
  green: 'success',
  orange: 'warning',
  red: 'danger',
};

const NUMBER_VARIANTS = {
  tile: 'h2',
  row: 'body-s-medium',
  details: 'h1',
} as const satisfies Record<
  ComplianceIndicatorSize,
  keyof AppTheme['textVariants']
>;

export default function ComplianceIndicator({
  value,
  size,
  accessible = true,
}: {
  value: number;
  size: ComplianceIndicatorSize;
  accessible?: boolean;
}) {
  const { t } = useTranslation();
  const { text, band } = shownCompliance(value);

  return (
    <Box
      accessible={accessible}
      accessibilityLabel={
        accessible
          ? t('common.compliance.label', { compliance: text })
          : undefined
      }
      alignItems={size === 'row' ? undefined : 'center'}
    >
      <Text
        variant={NUMBER_VARIANTS[size]}
        color={BAND_COLORS[band]}
        style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}
      >
        {text}
      </Text>
      {size !== 'row' && (
        <Text variant="body-xs-regular" color="textSecondary">
          {t('common.compliance.caption')}
        </Text>
      )}
    </Box>
  );
}
