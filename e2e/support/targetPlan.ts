import type { Platform } from './platform.ts';

export interface LocalTargetPlan {
  platform: Platform;
  device: string;
}

export type TargetPlan =
  | LocalTargetPlan
  | {
      platform: Platform;
      expoSimulators: { buildId: string; device: string };
      videoTouches: false;
    };

const TARGETS = [
  {
    platform: 'ios',
    buildIdVar: 'E2E_IOS_BUILD_ID',
    cloudDevice: 'iPhone 17 Pro',
    localDeviceVar: 'E2E_IOS_DEVICE',
    localDevice: 'BH e2e iPhone',
  },
  {
    platform: 'android',
    buildIdVar: 'E2E_ANDROID_BUILD_ID',
    cloudDevice: 'pixel_9',
    localDeviceVar: 'E2E_ANDROID_DEVICE',
    localDevice: 'BH_e2e_Pixel',
  },
] as const;

type Env = Readonly<Record<string, string | undefined>>;

function localTarget(
  platformConfig: (typeof TARGETS)[number],
  env: Env,
): LocalTargetPlan {
  return {
    platform: platformConfig.platform,
    device: env[platformConfig.localDeviceVar] ?? platformConfig.localDevice,
  };
}

export function planTargets(env: Env): TargetPlan[] {
  return TARGETS.map(platformConfig => {
    const buildId = env[platformConfig.buildIdVar];

    return buildId
      ? {
          platform: platformConfig.platform,
          expoSimulators: { buildId, device: platformConfig.cloudDevice },
          videoTouches: false,
        }
      : localTarget(platformConfig, env);
  });
}

export function planLocalTargets(env: Env): LocalTargetPlan[] {
  return TARGETS.map(platformConfig => localTarget(platformConfig, env));
}
