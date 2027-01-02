import {
  type Caller,
  type LockWorld,
  checkDataRefusal,
  decideRelease,
  decideTake,
  sessionHoldingAthlete,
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

describe('decideTake on a device check left behind', () => {
  function at(time: string): LockWorld {
    return world({ now: new Date(time) });
  }

  const check = decideTake(
    {},
    ['ios', 'android'],
    session('/wt/a', 'device check'),
    at('2026-12-28T12:00:00.000Z'),
  );

  it('takes over a device check whose worktree is gone', () => {
    const run = decideTake(
      check.state,
      ['ios'],
      command('/wt/b', 'e2e run', 202),
      world({ worktreeExists: worktree => worktree !== '/wt/a' }),
    );

    expect(run.verdicts).toEqual([
      {
        platform: 'ios',
        action: 'take over',
        from: expect.objectContaining({
          worktree: '/wt/a',
          purpose: 'device check',
        }),
        reason: 'its worktree /wt/a is gone',
      },
    ]);
  });

  it('refuses until nothing has used the device check for 2 hours, then takes it over', () => {
    const before = decideTake(
      check.state,
      ['ios', 'android'],
      session('/wt/b', 'device check'),
      at('2026-12-28T13:59:59.000Z'),
    );
    const after = decideTake(
      check.state,
      ['ios', 'android'],
      session('/wt/b', 'device check'),
      at('2026-12-28T14:00:01.000Z'),
    );

    expect(before.verdicts).toEqual([
      expect.objectContaining({ platform: 'ios', action: 'refuse' }),
      expect.objectContaining({ platform: 'android', action: 'refuse' }),
    ]);
    expect(after.verdicts).toEqual([
      expect.objectContaining({
        platform: 'ios',
        action: 'take over',
        reason: 'nothing used it for 2 hours',
      }),
      expect.objectContaining({
        platform: 'android',
        action: 'take over',
        reason: 'nothing used it for 2 hours',
      }),
    ]);
  });

  it('counts the 2 hours from the last command of its own worktree on either platform', () => {
    const build = decideTake(
      check.state,
      ['ios'],
      command('/wt/a', 'e2e build', 101),
      at('2026-12-28T13:30:00.000Z'),
    );
    const ended = decideRelease(
      build.state,
      ['ios'],
      command('/wt/a', 'e2e build', 101),
    );
    const later = at('2026-12-28T15:00:00.000Z');

    expect(
      decideTake(
        ended.state,
        ['ios', 'android'],
        command('/wt/b', 'e2e run', 202),
        later,
      ).verdicts,
    ).toEqual([
      expect.objectContaining({ platform: 'ios', action: 'refuse' }),
      expect.objectContaining({ platform: 'android', action: 'refuse' }),
    ]);
    expect(
      decideTake(
        ended.state,
        ['android'],
        command('/wt/b', 'e2e run', 202),
        at('2026-12-28T15:30:01.000Z'),
      ).verdicts,
    ).toEqual([expect.objectContaining({ action: 'take over' })]);
  });

  it('lets a worktree take a device check over its own running build', () => {
    const build = decideTake(
      {},
      ['ios'],
      command('/wt/a', 'e2e build', 101),
      world(),
    );
    const own = decideTake(
      build.state,
      ['ios', 'android'],
      session('/wt/a', 'device check'),
      world(),
    );
    const secondBuild = decideTake(
      own.state,
      ['ios'],
      command('/wt/a', 'e2e build', 102),
      world(),
    );
    const foreign = decideTake(
      build.state,
      ['ios', 'android'],
      session('/wt/b', 'device check'),
      world(),
    );

    expect(own.verdicts).toEqual([
      { platform: 'ios', action: 'take' },
      { platform: 'android', action: 'take' },
    ]);
    expect(secondBuild.verdicts).toEqual([
      expect.objectContaining({
        action: 'refuse',
        holder: expect.objectContaining({ pid: 101 }),
      }),
    ]);
    expect(foreign.verdicts).toEqual([
      expect.objectContaining({ platform: 'ios', action: 'refuse' }),
      { platform: 'android', action: 'take' },
    ]);
  });

  it('renews the device check when its worktree takes it again', () => {
    const again = decideTake(
      check.state,
      ['ios', 'android'],
      session('/wt/a', 'device check'),
      at('2026-12-28T13:30:00.000Z'),
    );
    const later = decideTake(
      again.state,
      ['ios', 'android'],
      session('/wt/b', 'device check'),
      at('2026-12-28T15:00:00.000Z'),
    );

    expect(again.verdicts).toEqual([
      expect.objectContaining({ platform: 'ios', action: 'pass' }),
      expect.objectContaining({ platform: 'android', action: 'pass' }),
    ]);
    expect(later.verdicts).toEqual([
      expect.objectContaining({ platform: 'ios', action: 'refuse' }),
      expect.objectContaining({ platform: 'android', action: 'refuse' }),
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
    const third = decideTake(
      foreign.state,
      ['ios', 'android'],
      session('/wt/c', 'device check'),
      world(),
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
    expect(third.verdicts).toEqual([
      expect.objectContaining({ platform: 'ios', action: 'refuse' }),
      expect.objectContaining({ platform: 'android', action: 'refuse' }),
    ]);
    expect(own.verdicts).toEqual([
      { platform: 'ios', action: 'release' },
      { platform: 'android', action: 'release' },
    ]);
    expect(next.verdicts).toEqual([
      { platform: 'ios', action: 'take' },
      { platform: 'android', action: 'take' },
    ]);
  });

  it('releases nothing when another worktree holds one of the platforms', () => {
    const ios = decideTake(
      {},
      ['ios'],
      session('/wt/a', 'device check'),
      world(),
    );
    const android = decideTake(
      ios.state,
      ['android'],
      session('/wt/b', 'device check'),
      world(),
    );
    const release = decideRelease(
      android.state,
      ['ios', 'android'],
      session('/wt/b', 'device check'),
    );
    const third = decideTake(
      release.state,
      ['android'],
      session('/wt/c', 'device check'),
      world(),
    );

    expect(release.verdicts).toContainEqual(
      expect.objectContaining({ platform: 'ios', action: 'refuse' }),
    );
    expect(third.verdicts).toEqual([
      expect.objectContaining({ platform: 'android', action: 'refuse' }),
    ]);
  });

  it('says a platform was not held when there is nothing of the caller to release', () => {
    expect(
      decideRelease({}, ['android'], session('/wt/a', 'device check')).verdicts,
    ).toEqual([{ platform: 'android', action: 'not held' }]);
  });
});

describe('sessionHoldingAthlete', () => {
  const check = decideTake(
    {},
    ['android'],
    session('/wt/a', 'device check'),
    world(),
  );

  it("names another worktree's device check, which a seed would change the athlete under", () => {
    expect(sessionHoldingAthlete(check.state, '/wt/b', world())).toEqual(
      expect.objectContaining({ worktree: '/wt/a', purpose: 'device check' }),
    );
  });

  it("lets the device check's own worktree seed", () => {
    expect(
      sessionHoldingAthlete(check.state, '/wt/a', world()),
    ).toBeUndefined();
  });

  it('lets an iOS and an Android e2e run from different worktrees seed side by side', () => {
    const ios = decideTake(
      {},
      ['ios'],
      command('/wt/a', 'e2e run', 101),
      world(),
    );

    expect(sessionHoldingAthlete(ios.state, '/wt/b', world())).toBeUndefined();
  });

  it('ignores a device check left behind', () => {
    expect(
      sessionHoldingAthlete(
        check.state,
        '/wt/b',
        world({ worktreeExists: () => false }),
      ),
    ).toBeUndefined();
  });
});

describe('checkDataRefusal', () => {
  const bothHeld = decideTake(
    {},
    ['ios', 'android'],
    session('/wt/a', 'device check'),
    world(),
  ).state;

  it("lets check data change the athlete under this worktree's device check on both platforms", () => {
    expect(checkDataRefusal(bothHeld, '/wt/a', world())).toBeUndefined();
  });

  it('refuses without a device check on both platforms, naming the platform not held', () => {
    const iosOnly = decideTake(
      {},
      ['ios'],
      session('/wt/a', 'device check'),
      world(),
    ).state;

    expect(checkDataRefusal({}, '/wt/a', world())).toEqual({
      platform: 'ios',
      reason: 'not held',
    });
    expect(checkDataRefusal(iosOnly, '/wt/a', world())).toEqual({
      platform: 'android',
      reason: 'not held',
    });
  });

  it("refuses under another worktree's device check and names it", () => {
    expect(checkDataRefusal(bothHeld, '/wt/b', world())).toEqual({
      platform: 'ios',
      reason: 'another worktree',
      holder: expect.objectContaining({
        worktree: '/wt/a',
        purpose: 'device check',
      }),
    });
  });

  it('refuses while any e2e run or build holds a platform, also one from its own worktree', () => {
    const ownBuild = decideTake(
      bothHeld,
      ['android'],
      command('/wt/a', 'e2e build', 101),
      world(),
    ).state;

    expect(checkDataRefusal(ownBuild, '/wt/a', world())).toEqual({
      platform: 'android',
      reason: 'busy',
      holder: expect.objectContaining({ purpose: 'e2e build', pid: 101 }),
    });
    expect(
      checkDataRefusal(
        ownBuild,
        '/wt/a',
        world({ isRunning: pid => pid !== 101 }),
      ),
    ).toBeUndefined();
  });

  it('refuses a device check of its own that nothing used for 2 hours, so another worktree may take it over', () => {
    const later = world({
      now: new Date(NOW.getTime() + 2 * 60 * 60 * 1000 + 1),
    });

    expect(checkDataRefusal(bothHeld, '/wt/a', later)).toEqual({
      platform: 'ios',
      reason: 'idle',
      holder: expect.objectContaining({ worktree: '/wt/a' }),
    });
  });
});
