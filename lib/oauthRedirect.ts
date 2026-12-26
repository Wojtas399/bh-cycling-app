export const INTERVALS_REDIRECT_URI = 'blackhorsecyclingapp://oauth/intervals';

export const GARMIN_REDIRECT_URI = 'blackhorsecyclingapp://oauth/garmin';

const OAUTH_REDIRECT = /^(?:blackhorsecyclingapp:\/\/|\/)oauth(?:[/?#]|$)/;

export function routeForSystemPath(path: string): string | null {
  return OAUTH_REDIRECT.test(path) ? null : path;
}
