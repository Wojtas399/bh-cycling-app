import config, { app } from './e2e.config';
import { planLocalTargets } from './e2e/support/targetPlan';
import { mobile } from '@e2e-dev/mobile';
import type { E2EConfig } from 'e2e';

export default {
  ...config,
  tests: 'e2e/device-check/**/*.e2e.ts',
  output: '.e2e/sign-in',
  targets: planLocalTargets(process.env).map(target => ({
    name: target.platform,
    engine: mobile({ platform: target.platform, device: target.device }),
    app,
  })),
} satisfies E2EConfig;
