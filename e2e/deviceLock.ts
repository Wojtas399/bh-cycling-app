import {
  SHARED_E2E_DIR,
  currentWorktree,
  describeHolder,
  readLockState,
  releaseDevices,
  takeDevices,
} from './deviceLockStore.ts';
import { PLATFORMS, type Platform } from './support/deviceLock.ts';
import { parseArgs } from 'node:util';

const USAGE = [
  'Usage: e2e/deviceLock.ts take ios|android|both --for <purpose>',
  '       e2e/deviceLock.ts release ios|android|both',
  '       e2e/deviceLock.ts status',
  '       e2e/deviceLock.ts command-start ios|android --for <purpose> --pid <pid>',
  '       e2e/deviceLock.ts command-end ios|android --pid <pid>',
].join('\n');

const { positionals, values } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: { for: { type: 'string' }, pid: { type: 'string' } },
});
const [action, target = ''] = positionals;

function platformsOf(name: string, allowBoth: boolean): Platform[] {
  if (name === 'ios' || name === 'android') return [name];

  if (allowBoth && name === 'both') return [...PLATFORMS];

  throw new Error(USAGE);
}

function required(value: string | undefined): string {
  if (!value) throw new Error(USAGE);

  return value;
}

function pidOf(value: string | undefined): number {
  const pid = Number(required(value));

  if (!Number.isInteger(pid) || pid <= 0) throw new Error(USAGE);

  return pid;
}

function devices(platforms: readonly Platform[]): string {
  return `${platforms.join(' and ')} device${platforms.length > 1 ? 's' : ''}`;
}

function status(): string {
  const state = readLockState();

  return [
    `Shared e2e state: ${SHARED_E2E_DIR}`,
    ...PLATFORMS.map(platform => {
      const { session, command } = state[platform] ?? {};
      const holders = [session, command].flatMap(holder =>
        holder ? [describeHolder(holder)] : [],
      );

      return `${platform}: ${holders.length > 0 ? holders.join('; ') : 'free'}`;
    }),
  ].join('\n');
}

try {
  const worktree = currentWorktree();

  if (action === 'take') {
    const platforms = platformsOf(target, true);
    const purpose = required(values.for);

    for (const line of takeDevices(platforms, {
      kind: 'session',
      worktree,
      purpose,
    })) {
      console.error(line);
    }

    process.stdout.write(
      `e2e lock: ${worktree} holds the ${devices(platforms)} for ${purpose}. Release with npm run e2e:lock -- release ${target}.\n`,
    );
  } else if (action === 'release') {
    const platforms = platformsOf(target, true);
    const verdicts = releaseDevices(platforms, { kind: 'session', worktree });

    for (const { platform, action: done } of verdicts) {
      process.stdout.write(
        done === 'release'
          ? `e2e lock: released the ${platform} device.\n`
          : `e2e lock: this worktree held no ${platform} device.\n`,
      );
    }
  } else if (action === 'status') {
    process.stdout.write(`${status()}\n`);
  } else if (action === 'command-start') {
    for (const line of takeDevices(platformsOf(target, false), {
      kind: 'command',
      worktree,
      purpose: required(values.for),
      pid: pidOf(values.pid),
    })) {
      console.error(line);
    }
  } else if (action === 'command-end') {
    releaseDevices(platformsOf(target, false), {
      kind: 'command',
      pid: pidOf(values.pid),
    });
  } else {
    throw new Error(USAGE);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
