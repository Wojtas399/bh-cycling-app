import type { ComponentProps } from 'react';

import Box from '@/components/Box';
import { useAppTheme } from '@/constants/theme';
import { useSurfaceTreatment } from '@/hooks/useSurfaceTreatment';
import type { StatusGlow } from '@/lib/statusGlow';

type SheenSurfaceProps = Omit<
  ComponentProps<typeof Box>,
  'backgroundColor' | 'bg' | 'borderRadius'
> & {
  glow?: StatusGlow | null;
};

export default function SheenSurface({
  glow = null,
  style,
  ...props
}: SheenSurfaceProps) {
  const { colors } = useAppTheme();
  const { paint, hairlineStrong } = useSurfaceTreatment({ kind: 'sheen' });
  const backgroundLayers = [
    glow &&
      `radial-gradient(ellipse 120% 140% at top left, ${glow.cornerColor} 0%, ${glow.fadeColor} 55%)`,
    paint === 'gradient' &&
      `linear-gradient(160deg, ${colors.sheenFrom}, ${colors.sheenTo})`,
  ].filter(layer => typeof layer === 'string');

  return (
    <Box
      borderWidth={1}
      borderColor={hairlineStrong ? 'hairlineStrong' : 'hairline'}
      {...props}
      borderRadius="xl"
      backgroundColor={paint === 'flat' ? 'sheenFrom' : undefined}
      style={[
        backgroundLayers.length > 0 && {
          experimental_backgroundImage: backgroundLayers.join(', '),
          experimental_backgroundRepeat: 'no-repeat',
        },
        style,
      ]}
    />
  );
}
