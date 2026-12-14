import { ignoreFailure } from './ignoreFailure';
import * as ScreenOrientation from 'expo-screen-orientation';

export function lockUpright(): void {
  ignoreFailure(() =>
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP),
  );
}

export function lockSideways(): void {
  ignoreFailure(() =>
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE),
  );
}
