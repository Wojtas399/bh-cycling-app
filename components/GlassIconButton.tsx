import type { ComponentProps } from 'react';

import GlassControl from '@/components/GlassControl';
import { useAppTheme } from '@/constants/theme';
import type { SurfacePlacement } from '@/lib/surfaceTreatment';
import { Ionicons } from '@expo/vector-icons';

const ICON_SIZE = 20;

export default function GlassIconButton({
  icon,
  label,
  size,
  placement,
  disabled,
  onPress,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  size: number;
  placement: SurfacePlacement;
  disabled?: boolean;
  onPress: () => void;
}) {
  const theme = useAppTheme();

  return (
    <GlassControl
      placement={placement}
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      accessibilityLabel={label}
      surfaceStyle={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={icon} size={ICON_SIZE} color={theme.colors.textPrimary} />
    </GlassControl>
  );
}
