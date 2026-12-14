import type { ComponentProps } from 'react';

import Text from '@/components/Text';

type GarminDeviceLineProps = Omit<
  ComponentProps<typeof Text>,
  'children' | 'variant' | 'color'
> & { device: string };

export default function GarminDeviceLine({
  device,
  ...layout
}: GarminDeviceLineProps) {
  return (
    <Text
      variant="body-xs-regular"
      color="textSecondary"
      numberOfLines={1}
      {...layout}
    >
      {device}
    </Text>
  );
}
