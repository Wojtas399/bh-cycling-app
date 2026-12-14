import { useAppTheme } from '@/constants/theme';
import { racePriorityColor } from '@/lib/racePriorityStyle';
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

  return (
    <Ionicons
      name="medal-outline"
      size={size}
      color={theme.colors[racePriorityColor(priority)]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
