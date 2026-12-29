import type { ReactNode } from 'react';

import Box from '@/components/Box';
import GlassControl from '@/components/GlassControl';
import { useAppTheme } from '@/constants/theme';
import type { SurfacePlacement } from '@/lib/surfaceTreatment';

const MIN_HEIGHT = 56;

interface ButtonProps {
  variant: 'primary' | 'secondary';
  placement: SurfacePlacement;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  children: ReactNode;
}

export default function Button({
  variant,
  placement,
  onPress,
  disabled,
  accessibilityLabel,
  children,
}: ButtonProps) {
  const { spacing } = useAppTheme();

  return (
    <Box alignSelf="stretch">
      <GlassControl
        placement={placement}
        prominent={variant === 'primary'}
        disabled={disabled}
        onPress={onPress}
        accessibilityLabel={accessibilityLabel}
        surfaceStyle={{
          minHeight: MIN_HEIGHT,
          borderRadius: MIN_HEIGHT / 2,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
        }}
      >
        {children}
      </GlassControl>
    </Box>
  );
}
