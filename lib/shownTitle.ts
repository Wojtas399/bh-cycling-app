import { t } from 'i18next';

export function shownTitle(
  name: string | null | undefined,
  kind: 'workout' | 'activity' | 'race',
): string {
  return name?.trim() || t(`common.untitled.${kind}`);
}
