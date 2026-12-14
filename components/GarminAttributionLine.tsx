import type { ComponentProps } from 'react';

import Text from '@/components/Text';

type GarminAttributionLineProps = Omit<
  ComponentProps<typeof Text>,
  'variant' | 'color'
>;

export default function GarminAttributionLine(
  props: GarminAttributionLineProps,
) {
  return <Text variant="body-xs-regular" color="textSecondary" {...props} />;
}
