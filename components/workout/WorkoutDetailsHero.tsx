import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import GarminDeviceLine from '@/components/GarminDeviceLine';
import Text from '@/components/Text';
import { useCalendarLabels } from '@/components/calendar/useCalendarLabels';
import WorkoutStatusPill from '@/components/workout/WorkoutStatusPill';
import {
  type LocalDateString,
  daysSinceMonday,
  fromLocalDateString,
} from '@/lib/localDate';
import type { WorkoutStatus } from '@/lib/workoutStatus';

export interface WorkoutDetailsHeroProps {
  status: WorkoutStatus;
  title: string;
  garminDevice: string | null;
  date: LocalDateString;
}

export default function WorkoutDetailsHero({
  status,
  title,
  garminDevice,
  date,
}: WorkoutDetailsHeroProps) {
  const { t } = useTranslation(undefined, { keyPrefix: 'workoutDetails' });
  const labels = useCalendarLabels();
  const day = fromLocalDateString(date);

  return (
    <Box gap="md">
      <Box gap="sm" paddingHorizontal="md">
        <WorkoutStatusPill status={status} />
        <Text variant="h2">{title}</Text>
        {garminDevice !== null && <GarminDeviceLine device={garminDevice} />}
        <Text variant="body-s-regular" color="textSecondary">
          {`${labels.day({
            date,
            dayOfMonth: day.getDate(),
            weekday: daysSinceMonday(day),
            month: day.getMonth(),
            year: day.getFullYear(),
          })} ${day.getFullYear()}`}
        </Text>
      </Box>

      {status === 'missed' && (
        <Box backgroundColor="dangerDim" borderRadius="lg" padding="md">
          <Text variant="body-s-medium">{t('missedBanner')}</Text>
        </Box>
      )}
    </Box>
  );
}
