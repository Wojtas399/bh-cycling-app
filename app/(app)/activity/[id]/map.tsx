import { useTranslation } from 'react-i18next';

import DetailsLoadError from '@/components/DetailsLoadError';
import MessageWithBack from '@/components/MessageWithBack';
import ActivityUnavailable from '@/components/activity/ActivityUnavailable';
import WithheldActivitySheet from '@/components/activity/WithheldActivitySheet';
import RouteMapScreen from '@/components/route/RouteMapScreen';
import { useActivityDetails } from '@/hooks/activity/useActivityDetails';
import { useWithheldActivitySheet } from '@/hooks/useWithheldActivitySheet';
import { awaitsGarminMatch, routeOf } from '@/lib/activityDetails';
import { useLocalSearchParams } from 'expo-router';

export default function ActivityRouteMapScreen() {
  const { t } = useTranslation(undefined, { keyPrefix: 'activityDetails' });
  const { id, day } = useLocalSearchParams<{ id: string; day: string }>();
  const details = useActivityDetails({ id, day });
  const { isError, error } = details.query;
  const data = awaitsGarminMatch(details.query.data, details.garminSettled)
    ? undefined
    : details.query.data;
  const withheldSheet = useWithheldActivitySheet();

  return (
    <>
      <RouteMapScreen
        availability={details.availability}
        summary={routeOf(data)}
        noSummary={
          data?.isWithheldActivity ? (
            <ActivityUnavailable
              activity={data}
              onShowHelp={withheldSheet.open}
            />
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
      <WithheldActivitySheet sheet={withheldSheet} />
    </>
  );
}
