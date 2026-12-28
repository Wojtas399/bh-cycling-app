import {
  type Caller,
  type CheckDataRefusal,
  type Holder,
  type LockState,
  type LockWorld,
  PLATFORMS,
  type Platform,
  type ReleaseVerdict,
  type Releaser,
  SESSION_IDLE_LIMIT_HOURS,
  type Verdict,
  checkDataRefusal,
  decideRelease,
  decideTake,
  sessionHoldingAthlete,
} from './support/deviceLock.ts';
import {
  existsSync,
  linkSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as v from 'valibot';

export const SHARED_E2E_DIR = join(
  homedir(),
  '.local',
  'state',
  'bh-cycling-app',
  'e2e',
);

const LOCK_FILE = join(SHARED_E2E_DIR, 'device-lock.json');
const MUTEX_FILE = join(SHARED_E2E_DIR, 'device-lock.mutex');
const MUTEX_WAIT_MS = 10_000;
const MUTEX_ORPHAN_AGE_MS = 30_000;

const commandSchema = v.object({
  worktree: v.string(),
  purpose: v.string(),
  pid: v.number(),
  since: v.string(),
});

const sessionSchema = v.object({
  worktree: v.string(),
  purpose: v.string(),
  since: v.string(),
  usedAt: v.string(),
});

const platformLockSchema = v.object({
  session: v.optional(sessionSchema),
  command: v.optional(commandSchema),
});

const lockStateSchema = v.object({
  ios: v.optional(platformLockSchema),
  android: v.optional(platformLockSchema),
});

export function currentWorktree(): string {
  return realpathSync(fileURLToPath(new URL('..', import.meta.url)));
}

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);

    return true;
  } catch (error) {
    return errorCode(error) === 'EPERM';
  }
}

function errorCode(error: unknown): unknown {
  return typeof error === 'object' && error !== null && 'code' in error
    ? error.code
    : undefined;
}

function lockWorld(): LockWorld {
  return { now: new Date(), isRunning, worktreeExists: existsSync };
}

function sleep(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function orphanedMutexInode(): number | undefined {
  try {
    const { ino, mtimeMs } = statSync(MUTEX_FILE);
    const pid = Number(readFileSync(MUTEX_FILE, 'utf8'));
    const orphaned =
      Number.isInteger(pid) && pid > 0
        ? !isRunning(pid)
        : Date.now() - mtimeMs > MUTEX_ORPHAN_AGE_MS;

    return orphaned ? ino : undefined;
  } catch (error) {
    if (errorCode(error) === 'ENOENT') return undefined;

    throw error;
  }
}

function breakOrphanedMutex(orphanInode: number): void {
  const aside = `${MUTEX_FILE}.orphan.${process.pid}`;

  try {
    renameSync(MUTEX_FILE, aside);
  } catch (error) {
    if (errorCode(error) === 'ENOENT') return;

    throw error;
  }

  if (statSync(aside).ino !== orphanInode) {
    try {
      linkSync(aside, MUTEX_FILE);
    } catch (error) {
      if (errorCode(error) !== 'EEXIST') throw error;
    }
  }

  rmSync(aside, { force: true });
}

function withMutex<T>(work: () => T): T {
  mkdirSync(SHARED_E2E_DIR, { recursive: true });
  const claim = `${MUTEX_FILE}.${process.pid}`;
  const deadline = Date.now() + MUTEX_WAIT_MS;

  writeFileSync(claim, String(process.pid));

  try {
    for (;;) {
      try {
        linkSync(claim, MUTEX_FILE);
        break;
      } catch (error) {
        if (errorCode(error) !== 'EEXIST') throw error;
      }

      const orphanInode = orphanedMutexInode();

      if (orphanInode !== undefined) {
        breakOrphanedMutex(orphanInode);
      } else if (Date.now() > deadline) {
        throw new Error(
          `e2e lock: ${MUTEX_FILE} has been busy for ${MUTEX_WAIT_MS / 1000} s. If no e2e lock command is running, delete it.`,
        );
      } else {
        sleep(25);
      }
    }
  } finally {
    rmSync(claim, { force: true });
  }

  try {
    return work();
  } finally {
    rmSync(MUTEX_FILE, { force: true });
  }
}

export function readLockState(): LockState {
  if (!existsSync(LOCK_FILE)) return {};

  const parsed = v.safeParse(
    lockStateSchema,
    JSON.parse(readFileSync(LOCK_FILE, 'utf8')),
  );

  if (!parsed.success) {
    throw new Error(
      `e2e lock: ${LOCK_FILE} isn't a lock this script wrote. Check that no e2e run, build or device check is going, then delete it.`,
    );
  }

  return parsed.output;
}

function writeLockState(state: LockState): void {
  const held: LockState = {};

  for (const platform of PLATFORMS) {
    const lock = state[platform];

    if (lock?.session || lock?.command) held[platform] = lock;
  }

  if (Object.keys(held).length === 0) {
    rmSync(LOCK_FILE, { force: true });

    return;
  }

  const pending = `${LOCK_FILE}.${process.pid}.pending`;

  writeFileSync(pending, `${JSON.stringify(held, null, 2)}\n`);
  renameSync(pending, LOCK_FILE);
}

export function describeHolder(holder: Holder): string {
  return 'pid' in holder
    ? `${holder.purpose} from ${holder.worktree} (pid ${holder.pid}, since ${holder.since})`
    : `${holder.purpose} from ${holder.worktree} (since ${holder.since}, last used ${holder.usedAt})`;
}

function refusal(platform: Platform, holder: Holder): string {
  const rule =
    'pid' in holder
      ? 'Wait for it to finish.'
      : `Wait until it is released. It frees itself after ${SESSION_IDLE_LIMIT_HOURS} hours without use, or at once when its worktree is gone.`;

  return `e2e lock: the ${platform} device is held by ${describeHolder(holder)}. ${rule}`;
}

function report(verdict: Verdict): string | undefined {
  switch (verdict.action) {
    case 'refuse':
      return refusal(verdict.platform, verdict.holder);
    case 'take over':
      return `e2e lock: took over the ${verdict.platform} device from ${describeHolder(verdict.from)}, because ${verdict.reason}.`;
    case 'pass':
      return `e2e lock: the ${verdict.platform} device goes through under this worktree's ${verdict.holder.purpose}.`;
    case 'take':
      return undefined;
  }
}

export function takeDevices(
  platforms: readonly Platform[],
  caller: Caller,
): string[] {
  const { verdicts } = withMutex(() => {
    const decision = decideTake(
      readLockState(),
      platforms,
      caller,
      lockWorld(),
    );

    if (decision.verdicts.every(verdict => verdict.action !== 'refuse')) {
      writeLockState(decision.state);
    }

    return decision;
  });
  const refusals = verdicts.flatMap(verdict =>
    verdict.action === 'refuse' ? [report(verdict)] : [],
  );

  if (refusals.length > 0) {
    throw new Error(refusals.join('\n'));
  }

  return verdicts.flatMap(verdict => {
    const line = report(verdict);

    return line === undefined ? [] : [line];
  });
}

export function releaseDevices(
  platforms: readonly Platform[],
  releaser: Releaser,
): ReleaseVerdict[] {
  const { verdicts } = withMutex(() => {
    const decision = decideRelease(readLockState(), platforms, releaser);

    if (decision.verdicts.every(verdict => verdict.action !== 'refuse')) {
      writeLockState(decision.state);
    }

    return decision;
  });
  const refusals = verdicts.flatMap(verdict =>
    verdict.action === 'refuse'
      ? [
          `e2e lock: the ${verdict.platform} device is held by ${describeHolder(verdict.holder)}, not by this worktree.`,
        ]
      : [],
  );

  if (refusals.length > 0) {
    throw new Error(refusals.join('\n'));
  }

  return verdicts;
}

export function refuseIfAthleteHeldByAnotherWorktree(action: string): void {
  const session = sessionHoldingAthlete(
    readLockState(),
    currentWorktree(),
    lockWorld(),
  );

  if (session) {
    throw new Error(
      `the e2e devices are held by ${describeHolder(session)}, and ${action} would change the test athlete under it. Run it from that worktree, or wait until it is released.`,
    );
  }
}

const TAKE_THE_DEVICE_CHECK =
  'npm run e2e:lock -- take both --for "device check"';

function checkDataRefusalMessage(
  refusal: CheckDataRefusal,
  action: string,
): string {
  switch (refusal.reason) {
    case 'busy':
      return `${describeHolder(refusal.holder)} holds the ${refusal.platform} device, and ${action} would change the test athlete under it. Wait for it to finish.`;
    case 'another worktree':
      return `the e2e devices are held by ${describeHolder(refusal.holder)}, and ${action} would change the test athlete under it. Wait until it is released.`;
    case 'idle':
      return `nothing used this worktree's ${refusal.holder.purpose} on the ${refusal.platform} device for ${SESSION_IDLE_LIMIT_HOURS} hours, so another worktree may take it over. Renew it with ${TAKE_THE_DEVICE_CHECK}, then run this again.`;
    case 'not held':
      return `${action} changes the shared test athlete, so it needs this worktree's device check on both platforms, and this worktree doesn't hold the ${refusal.platform} device. Take both with ${TAKE_THE_DEVICE_CHECK}, then run this again.`;
  }
}

export function refuseUnlessDeviceCheckHoldsAthlete(action: string): void {
  const refusal = checkDataRefusal(
    readLockState(),
    currentWorktree(),
    lockWorld(),
  );

  if (refusal) throw new Error(checkDataRefusalMessage(refusal, action));
}
