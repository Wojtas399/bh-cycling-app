import type { QueryClient } from '@tanstack/react-query';

export const garminKeys = {
  all: ['garmin'] as const,
};

export async function removeGarminQueries(client: QueryClient): Promise<void> {
  await client.cancelQueries({ queryKey: garminKeys.all });
  client.removeQueries({ queryKey: garminKeys.all });
}
