import Constants from 'expo-constants';

export const GARMIN_REDIRECT_URI = 'https://bh-cycling.web.app/oauth/garmin';

export const GARMIN_ANDROID_REDIRECT_URI =
  'blackhorsecyclingapp://oauth/garmin';

export const INTERVALS_REDIRECT_URI: string =
  Constants.expoConfig?.extra?.intervalsRedirectUri ?? '';

const OAUTH_REDIRECT =
  /^(?:blackhorsecyclingapp:\/\/|https:\/\/bh-cycling\.web\.app\/|\/)oauth(?:[/?#]|$)/;

export function routeForSystemPath(path: string): string | null {
  return OAUTH_REDIRECT.test(path) ? null : path;
}
