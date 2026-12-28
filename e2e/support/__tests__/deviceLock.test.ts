import {
  type Caller,
  type LockWorld,
  decideRelease,
  decideTake,
} from '../deviceLock';

const NOW = new Date('2026-12-28T12:00:00.000Z');

function world(overrides: Partial<LockWorld> = {}): LockWorld {
  return {
    now: NOW,
    isRunning: () => true,
    worktreeExists: () => true,
    ...overrides,
  };
}

function command(worktree: string, purpose: string, pid: number): Caller {
  return { kind: 'command', worktree, purpose, pid };
}

function session(worktree: string, purpose: string): Caller {
  return { kind: 'session', worktree, purpose };
}

describe('decideTake', () => {
  it('lets an e2e run take a free platform, then refuses a run from another worktree and names the holder', () => {
    const first = decideTake(
      {},
      ['ios'],
      command('/wt/a', 'e2e run', 101),
      world(),
    );
    const second = decideTake(
      first.state,
      ['ios'],
      command('/wt/b', 'e2e build', 202),
      world(),
    );

    expect(first.verdicts).toEqual([{ platform: 'ios', action: 'take' }]);
    expect(second.verdicts).toEqual([
      {
        platform: 'ios',
        action: 'refuse',
        holder: expect.objectContaining({
          worktree: '/wt/a',
          purpose: 'e2e run',
          pid: 101,
        }),
      },
    ]);
  });

  it('takes over a platform whose e2e run died, and says from whom', () => {
    const dead = decideTake(
      {},
      ['android'],
      command('/wt/a', 'e2e run', 101),
      world(),
    );
    const next = decideTake(
      dead.state,
      ['android'],
      command('/wt/b', 'e2e run', 202),
      world({ isRunning: pid => pid !== 101 }),
    );
    const after = decideTake(
      next.state,
      ['android'],
      command('/wt/c', 'e2e build', 303),
      world(),
    );

    expect(next.verdicts).toEqual([
      {
        platform: 'android',
        action: 'take over',
        from: expect.objectContaining({ worktree: '/wt/a', pid: 101 }),
        reason: 'pid 101 is gone',
      },
    ]);
    expect(after.verdicts).toEqual([
      {
        platform: 'android',
        action: 'refuse',
        holder: expect.objectContaining({ worktree: '/wt/b', pid: 202 }),
      },
    ]);
  });

  it('takes both platforms for a device check or neither', () => {
    const androidRun = decideTake(
      {},
      ['android'],
      command('/wt/b', 'e2e run', 202),
      world(),
    );
    const refused = decideTake(
      androidRun.state,
      ['ios', 'android'],
      session('/wt/a', 'device check'),
      world(),
    );
    const iosRun = decideTake(
      refused.state,
      ['ios'],
      command('/wt/c', 'e2e run', 303),
      world(),
    );
    const bothFree = decideTake(
      {},
      ['ios', 'android'],
      session('/wt/a', 'device check'),
      world(),
    );

    expect(refused.verdicts).toEqual([
      { platform: 'ios', action: 'take' },
      {
        platform: 'android',
        action: 'refuse',
        holder: expect.objectContaining({
          worktree: '/wt/b',
          purpose: 'e2e run',
        }),
      },
    ]);
    expect(iosRun.verdicts).toEqual([{ platform: 'ios', action: 'take' }]);
    expect(bothFree.verdicts).toEqual([
      { platform: 'ios', action: 'take' },
      { platform: 'android', action: 'take' },
    ]);
  });

  it('keeps refusing other worktrees while a device check holds, though no process of it runs', () => {
    const check = decideTake(
      {},
      ['ios', 'android'],
      session('/wt/a', 'device check'),
      world(),
    );
    const run = decideTake(
      check.state,
      ['ios'],
      command('/wt/b', 'e2e run', 202),
      world({ isRunning: pid => pid === 202 }),
    );

    expect(run.verdicts).toEqual([
      {
        platform: 'ios',
        action: 'refuse',
        holder: expect.objectContaining({
          worktree: '/wt/a',
          purpose: 'device check',
        }),
      },
    ]);
  });

  it("lets the device check's own worktree run its commands through, one at a time per platform", () => {
    const check = decideTake(
      {},
      ['ios', 'android'],
      session('/wt/a', 'device check'),
      world(),
    );
    const build = decideTake(
      check.state,
      ['ios'],
      command('/wt/a', 'e2e build', 101),
      world(),
    );
    const secondRun = decideTake(
      build.state,
      ['ios'],
      command('/wt/a', 'e2e run', 102),
      world(),
    );
    const androidRun = decideTake(
      build.state,
      ['android'],
      command('/wt/a', 'e2e run', 103),
      world(),
    );

    expect(build.verdicts).toEqual([
      {
        platform: 'ios',
        action: 'pass',
        holder: expect.objectContaining({
          worktree: '/wt/a',
          purpose: 'device check',
        }),
      },
    ]);
    expect(secondRun.verdicts).toEqual([
      {
        platform: 'ios',
        action: 'refuse',
        holder: expect.objectContaining({ purpose: 'e2e build', pid: 101 }),
      },
    ]);
    expect(androidRun.verdicts).toEqual([
      expect.objectContaining({ platform: 'android', action: 'pass' }),
    ]);
  });

  it('refuses a second e2e run from the same worktree on the same platform', () => {
    const first = decideTake(
      {},
      ['ios'],
      command('/wt/a', 'e2e run', 101),
      world(),
    );
    const second = decideTake(
      first.state,
      ['ios'],
      command('/wt/a', 'e2e run', 102),
      world(),
    );

    expect(second.verdicts).toEqual([
      expect.objectContaining({ platform: 'ios', action: 'refuse' }),
    ]);
  });
});

describe('decideRelease', () => {
  it('frees the platform when an e2e run ends, also after a failure', () => {
    const run = decideTake(
      {},
      ['ios'],
      command('/wt/a', 'e2e run', 101),
      world(),
    );
    const ended = decideRelease(
      run.state,
      ['ios'],
      command('/wt/a', 'e2e run', 101),
    );
    const next = decideTake(
      ended.state,
      ['ios'],
      command('/wt/b', 'e2e build', 202),
      world(),
    );

    expect(ended.verdicts).toEqual([{ platform: 'ios', action: 'release' }]);
    expect(next.verdicts).toEqual([{ platform: 'ios', action: 'take' }]);
  });

  it("keeps the device check's hold when one of its commands ends", () => {
    const check = decideTake(
      {},
      ['ios', 'android'],
      session('/wt/a', 'device check'),
      world(),
    );
    const build = decideTake(
      check.state,
      ['ios'],
      command('/wt/a', 'e2e build', 101),
      world(),
    );
    const ended = decideRelease(
      build.state,
      ['ios'],
      command('/wt/a', 'e2e build', 101),
    );
    const other = decideTake(
      ended.state,
      ['ios'],
      command('/wt/b', 'e2e run', 202),
      world(),
    );
    const own = decideTake(
      ended.state,
      ['ios'],
      command('/wt/a', 'e2e run', 102),
      world(),
    );

    expect(other.verdicts).toEqual([
      expect.objectContaining({
        action: 'refuse',
        holder: expect.objectContaining({ purpose: 'device check' }),
      }),
    ]);
    expect(own.verdicts).toEqual([expect.objectContaining({ action: 'pass' })]);
  });

  it('releases a device check only for the worktree that holds it', () => {
    const check = decideTake(
      {},
      ['ios', 'android'],
      session('/wt/a', 'device check'),
      world(),
    );
    const foreign = decideRelease(
      check.state,
      ['ios', 'android'],
      session('/wt/b', 'device check'),
    );
    const own = decideRelease(
      check.state,
      ['ios', 'android'],
      session('/wt/a', 'device check'),
    );
    const next = decideTake(
      own.state,
      ['ios', 'android'],
      session('/wt/b', 'device check'),
      world(),
    );

    expect(foreign.verdicts).toEqual([
      expect.objectContaining({ platform: 'ios', action: 'refuse' }),
      expect.objectContaining({ platform: 'android', action: 'refuse' }),
    ]);
    expect(foreign.state).toBe(check.state);
    expect(own.verdicts).toEqual([
      { platform: 'ios', action: 'release' },
      { platform: 'android', action: 'release' },
    ]);
    expect(next.verdicts).toEqual([
      { platform: 'ios', action: 'take' },
      { platform: 'android', action: 'take' },
    ]);
  });

  it('says a platform was not held when there is nothing of the caller to release', () => {
    expect(
      decideRelease({}, ['android'], session('/wt/a', 'device check')).verdicts,
    ).toEqual([{ platform: 'android', action: 'not held' }]);
  });
});
