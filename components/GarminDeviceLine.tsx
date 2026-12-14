import type { ComponentProps } from 'react';

import GarminAttributionLine from '@/components/GarminAttributionLine';

type GarminDeviceLineProps = Omit<
  ComponentProps<typeof GarminAttributionLine>,
  'children'
> & { device: string };

export default function GarminDeviceLine({
  device,
  ...layout
}: GarminDeviceLineProps) {
  return (
    <GarminAttributionLine numberOfLines={1} {...layout}>
      {device}
    </GarminAttributionLine>
  );
}
