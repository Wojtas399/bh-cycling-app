import { useTranslation } from 'react-i18next';

import MessageWithBack from '@/components/MessageWithBack';
import type { WithheldActivityDetails } from '@/lib/activityDetails';

export default function ActivityUnavailable({
  activity,
}: {
  activity: WithheldActivityDetails;
}) {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'common.withheldActivity',
  });

  return (
    <MessageWithBack
      title={t(`title.${activity.source}`)}
      message={[activity.startTime, t('noData')].join(' · ')}
    />
  );
}
