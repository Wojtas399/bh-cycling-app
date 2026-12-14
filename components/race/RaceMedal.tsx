import { useAppTheme } from '@/constants/theme';
import { useRacePriorityStyle } from '@/hooks/useRacePriorityStyle';
import type { RacePriority } from '@/lib/races';
import { Ionicons } from '@expo/vector-icons';

export default function RaceMedal({
  priority,
  size,
}: {
  priority: RacePriority;
  size: number;
}) {
  const theme = useAppTheme();
  const { color } = useRacePriorityStyle(priority);

  return (
    <Ionicons
      name="medal-outline"
      size={size}
      color={theme.colors[color]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
