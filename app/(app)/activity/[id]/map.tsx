import { useTranslation } from 'react-i18next';

import DetailsLoadError from '@/components/DetailsLoadError';
import MessageWithBack from '@/components/MessageWithBack';
import ActivityUnavailable from '@/components/activity/ActivityUnavailable';
import RouteMapScreen from '@/components/route/RouteMapScreen';
import { useActivityDetails } from '@/hooks/activity/useActivityDetails';
import { routeOf } from '@/lib/activityDetails';
import { useLocalSearchParams } from 'expo-router';

export default function ActivityRouteMapScreen() {
  const { t } = useTranslation(undefined, { keyPrefix: 'activityDetails' });
  const { id, day } = useLocalSearchParams<{ id: string; day: string }>();
  const details = useActivityDetails({ id, day });
  const { data, isError, error } = details.query;

  return (
    <RouteMapScreen
      availability={details.availability}
      summary={routeOf(data)}
      noSummary={
        data?.isWithheldActivity ? (
          <ActivityUnavailable activity={data} />
        ) : (
          <MessageWithBack message={t('routeMissing')} />
        )
      }
      detailsError={
        isError ? (
          <DetailsLoadError
            keyPrefix="activityDetails"
            error={error}
            onRetry={() => void details.refetch()}
          />
        ) : null
      }
      missingRouteMessage={t('routeMissing')}
    />
  );
}
