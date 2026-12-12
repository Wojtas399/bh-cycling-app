import { useState } from 'react';

import { type ArrivalDirection, arrivalDirection } from '@/lib/calendarArrival';

export function useArrivalDirection(rangeStart: Date): ArrivalDirection {
  const start = rangeStart.getTime();
  const [shown, setShown] = useState<{
    start: number;
    direction: ArrivalDirection;
  }>({ start, direction: 0 });

  if (shown.start !== start) {
    const next = { start, direction: arrivalDirection(shown.start, start) };

    setShown(next);

    return next.direction;
  }

  return shown.direction;
}
