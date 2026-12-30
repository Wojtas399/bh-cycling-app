import { PLATFORMS, type Platform } from './platform.ts';
import * as v from 'valibot';

export const SESSION_IDLE_LIMIT_HOURS = 2;

const commandHoldSchema = v.object({
  worktree: v.string(),
  purpose: v.string(),
  pid: v.number(),
  since: v.string(),
});

const sessionHoldSchema = v.object({
  worktree: v.string(),
  purpose: v.string(),
  since: v.string(),
  usedAt: v.string(),
});

const platformLockSchema = v.object({
  session: v.optional(sessionHoldSchema),
  command: v.optional(commandHoldSchema),
});

export const lockStateSchema = v.record(
  v.picklist(PLATFORMS),
  platformLockSchema,
);

export type CommandHold = v.InferOutput<typeof commandHoldSchema>;

export type SessionHold = v.InferOutput<typeof sessionHoldSchema>;

export type Holder = CommandHold | SessionHold;

export type PlatformLock = v.InferOutput<typeof platformLockSchema>;

export type LockState = v.InferOutput<typeof lockStateSchema>;

export type Caller =
  | { kind: 'command'; worktree: string; purpose: string; pid: number }
  | { kind: 'session'; worktree: string; purpose: string };

export type Releaser =
  | { kind: 'command'; pid: number }
  | { kind: 'session'; worktree: string };

export interface LockWorld {
  now: Date;
  isRunning: (pid: number) => boolean;
  worktreeExists: (worktree: string) => boolean;
}

export type Verdict =
  | { platform: Platform; action: 'take' }
  | { platform: Platform; action: 'pass'; holder: SessionHold }
  | {
      platform: Platform;
      action: 'take over';
      from: Holder;
      reason: string;
    }
  | { platform: Platform; action: 'refuse'; holder: Holder };

export interface TakeDecision {
  verdicts: Verdict[];
  state: LockState;
}

function abandonedReason(
  session: SessionHold,
  world: LockWorld,
): string | undefined {
  if (!world.worktreeExists(session.worktree)) {
    return `its worktree ${session.worktree} is gone`;
  }

  const idleMs = world.now.getTime() - new Date(session.usedAt).getTime();

  return idleMs > SESSION_IDLE_LIMIT_HOURS * 60 * 60 * 1000
    ? `nothing used it for ${SESSION_IDLE_LIMIT_HOURS} hours`
    : undefined;
}

function decidePlatform(
  platform: Platform,
  lock: PlatformLock,
  caller: Caller,
  world: LockWorld,
): Verdict {
  const { command, session } = lock;
  const commandRuns = command !== undefined && world.isRunning(command.pid);
  const ownSessionOverOwnCommand =
    caller.kind === 'session' && command?.worktree === caller.worktree;

  if (command && commandRuns && !ownSessionOverOwnCommand) {
    return { platform, action: 'refuse', holder: command };
  }

  if (session && session.worktree !== caller.worktree) {
    const reason = abandonedReason(session, world);

    return reason
      ? { platform, action: 'take over', from: session, reason }
      : { platform, action: 'refuse', holder: session };
  }

  if (command && !commandRuns) {
    return {
      platform,
      action: 'take over',
      from: command,
      reason: `pid ${command.pid} is gone`,
    };
  }

  return session
    ? { platform, action: 'pass', holder: session }
    : { platform, action: 'take' };
}

function nextLock(
  lock: PlatformLock,
  caller: Caller,
  world: LockWorld,
): PlatformLock {
  const now = world.now.toISOString();
  const ownSession =
    lock.session?.worktree === caller.worktree ? lock.session : undefined;

  if (caller.kind === 'command') {
    return {
      session: ownSession,
      command: {
        worktree: caller.worktree,
        purpose: caller.purpose,
        pid: caller.pid,
        since: now,
      },
    };
  }

  return {
    session: ownSession ?? {
      worktree: caller.worktree,
      purpose: caller.purpose,
      since: now,
      usedAt: now,
    },
    command:
      lock.command && world.isRunning(lock.command.pid)
        ? lock.command
        : undefined,
  };
}

function touchSessions(
  state: LockState,
  worktree: string,
  now: string,
): LockState {
  const next: LockState = {};

  for (const platform of PLATFORMS) {
    const lock = state[platform];

    if (lock) {
      next[platform] =
        lock.session?.worktree === worktree
          ? { ...lock, session: { ...lock.session, usedAt: now } }
          : lock;
    }
  }

  return next;
}

export function decideTake(
  state: LockState,
  platforms: readonly Platform[],
  caller: Caller,
  world: LockWorld,
): TakeDecision {
  const verdicts = platforms.map(platform =>
    decidePlatform(platform, state[platform] ?? {}, caller, world),
  );

  if (verdicts.some(verdict => verdict.action === 'refuse')) {
    return { verdicts, state };
  }

  const next: LockState = { ...state };

  for (const platform of platforms) {
    next[platform] = nextLock(state[platform] ?? {}, caller, world);
  }

  return {
    verdicts,
    state: touchSessions(next, caller.worktree, world.now.toISOString()),
  };
}

export type ReleaseVerdict =
  | { platform: Platform; action: 'release' | 'not held' }
  | { platform: Platform; action: 'refuse'; holder: SessionHold };

export interface ReleaseDecision {
  verdicts: ReleaseVerdict[];
  state: LockState;
}

function releasePlatform(
  platform: Platform,
  lock: PlatformLock,
  caller: Releaser,
): { verdict: ReleaseVerdict; lock: PlatformLock } {
  if (caller.kind === 'command') {
    return lock.command?.pid === caller.pid
      ? {
          verdict: { platform, action: 'release' },
          lock: { session: lock.session },
        }
      : { verdict: { platform, action: 'not held' }, lock };
  }

  if (!lock.session) {
    return { verdict: { platform, action: 'not held' }, lock };
  }

  return lock.session.worktree === caller.worktree
    ? {
        verdict: { platform, action: 'release' },
        lock: { command: lock.command },
      }
    : {
        verdict: { platform, action: 'refuse', holder: lock.session },
        lock,
      };
}

export function decideRelease(
  state: LockState,
  platforms: readonly Platform[],
  caller: Releaser,
): ReleaseDecision {
  const released = platforms.map(platform =>
    releasePlatform(platform, state[platform] ?? {}, caller),
  );
  const verdicts = released.map(({ verdict }) => verdict);

  if (verdicts.some(verdict => verdict.action === 'refuse')) {
    return { verdicts, state };
  }

  const next: LockState = { ...state };

  platforms.forEach((platform, index) => {
    next[platform] = released[index].lock;
  });

  return { verdicts, state: next };
}

export function sessionHoldingAthlete(
  state: LockState,
  worktree: string,
  world: LockWorld,
): SessionHold | undefined {
  return PLATFORMS.map(platform => state[platform]?.session).find(
    session =>
      session !== undefined &&
      session.worktree !== worktree &&
      abandonedReason(session, world) === undefined,
  );
}

export type CheckDataRefusal =
  | { platform: Platform; reason: 'busy'; holder: CommandHold }
  | { platform: Platform; reason: 'another worktree'; holder: SessionHold }
  | { platform: Platform; reason: 'idle'; holder: SessionHold }
  | { platform: Platform; reason: 'not held' };

function checkDataRefusalOn(
  platform: Platform,
  lock: PlatformLock,
  worktree: string,
  world: LockWorld,
): CheckDataRefusal | undefined {
  const { command, session } = lock;

  if (command && world.isRunning(command.pid)) {
    return { platform, reason: 'busy', holder: command };
  }

  if (!session) return { platform, reason: 'not held' };

  const abandoned = abandonedReason(session, world) !== undefined;

  if (session.worktree !== worktree) {
    return abandoned
      ? { platform, reason: 'not held' }
      : { platform, reason: 'another worktree', holder: session };
  }

  return abandoned ? { platform, reason: 'idle', holder: session } : undefined;
}

export function checkDataRefusal(
  state: LockState,
  worktree: string,
  world: LockWorld,
): CheckDataRefusal | undefined {
  for (const platform of PLATFORMS) {
    const refusal = checkDataRefusalOn(
      platform,
      state[platform] ?? {},
      worktree,
      world,
    );

    if (refusal) return refusal;
  }

  return undefined;
}
