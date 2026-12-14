import { type UnplannedActivity, activityMetrics } from './calendarItems';
import { formatMetric } from './formatWorkoutMetric';
import { GENERIC_SPORT_ICON, type SportIconName, sportIcon } from './sportIcon';
import {
  type WithheldActivityWords,
  withheldActivityText,
} from './withheldActivity';

export interface ActivityTileWords {
  withheldActivity: WithheldActivityWords;
  load: (load: string) => string;
}

export interface ActivityTileContent {
  title: string;
  icon: SportIconName;
  garminDevice?: string;
  facts?: string;
}

export function activityTileContent(
  activity: UnplannedActivity,
  words: ActivityTileWords,
): ActivityTileContent {
  if (activity.isWithheldActivity) {
    return {
      ...withheldActivityText(activity, words.withheldActivity),
      icon: GENERIC_SPORT_ICON,
    };
  }

  const facts = activityMetrics(activity).map(({ metric, value }) =>
    metric === 'load'
      ? words.load(formatMetric(metric, value))
      : formatMetric(metric, value),
  );

  return {
    title: activity.name,
    icon: sportIcon(activity.type),
    ...(activity.garminDevice !== undefined && {
      garminDevice: activity.garminDevice,
    }),
    ...(facts.length > 0 && { facts: facts.join(' · ') }),
  };
}
