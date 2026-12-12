import { routeForSystemPath } from '@/lib/oauthRedirect';

export function redirectSystemPath({ path }: { path: string }) {
  return routeForSystemPath(path);
}
