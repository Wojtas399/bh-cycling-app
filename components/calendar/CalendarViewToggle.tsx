import { useTranslation } from 'react-i18next';

import SegmentedControl from '@/components/SegmentedControl';
import { useAppTheme } from '@/constants/theme';
import { CALENDAR_VIEWS, type CalendarView } from '@/lib/calendarView';

export interface CalendarViewToggleProps {
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
}

export default function CalendarViewToggle({
  view,
  onViewChange,
}: CalendarViewToggleProps) {
  const { t } = useTranslation(undefined, { keyPrefix: 'calendar' });
  const { spacing } = useAppTheme();

  return (
    <SegmentedControl
      options={CALENDAR_VIEWS}
      selected={view}
      onSelect={onViewChange}
      labelOf={option => t(option)}
      segmentStyle={{
        paddingHorizontal: spacing.base,
        paddingVertical: spacing.xs,
      }}
    />
  );
}
