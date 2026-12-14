type ChartStatus =
  | 'loading'
  | 'notConnected'
  | 'off'
  | 'needsScope'
  | 'error'
  | 'empty'
  | 'ready';

export function offersLandscapeView({
  status,
}: {
  status: ChartStatus;
}): boolean {
  return status === 'ready';
}
