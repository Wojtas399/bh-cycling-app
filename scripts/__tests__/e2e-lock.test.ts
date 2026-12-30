import { spawn, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const REPO_ROOT = path.join(__dirname, '..', '..');
const LOCK_SCRIPT = path.join(REPO_ROOT, 'scripts', 'e2e-lock.sh');
const LOCK_CLI = path.join(REPO_ROOT, 'e2e', 'deviceLock.ts');

const SLOW_TO_STOP_STEP = `#!/usr/bin/env bash
sleep 30 &
echo $! >"$DIR/grandchild.pid"
trap 'node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON "$LOCK_CLI" status >"$DIR/lock-while-stopping.txt"; exit 0' TERM
echo $$ >"$DIR/step.pid"
wait
`;

const FAILING_STEP = `#!/usr/bin/env bash
echo $$ >"$DIR/step.pid"
exit 3
`;

const HOLDER = `set -euo pipefail
source "$LOCK_SCRIPT"
hold_e2e_device ios "lock test"
run_e2e_step bash "$DIR/step.sh"
echo "after the step" >"$DIR/after.txt"
`;

let dir: string;

function file(name: string): string {
  return path.join(dir, name);
}

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);

    return true;
  } catch {
    return false;
  }
}

function pidIn(name: string): number {
  return Number(fs.readFileSync(file(name), 'utf8').trim());
}

async function until(condition: () => boolean): Promise<void> {
  const deadline = Date.now() + 10_000;

  while (!condition()) {
    if (Date.now() > deadline) throw new Error('timed out');

    await new Promise(resolve => setTimeout(resolve, 50));
  }
}

function env() {
  return {
    ...process.env,
    HOME: file('home'),
    DIR: dir,
    LOCK_SCRIPT,
    LOCK_CLI,
  };
}

function lockStatus(): string {
  return spawnSync(
    'node',
    ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', LOCK_CLI, 'status'],
    { encoding: 'utf8', env: env() },
  ).stdout;
}

function startHolder(step: string) {
  fs.writeFileSync(file('step.sh'), step);
  fs.writeFileSync(file('holder.sh'), HOLDER);

  const holder = spawn('bash', [file('holder.sh')], {
    env: env(),
    stdio: 'ignore',
  });
  const exited = new Promise<number | null>(resolve =>
    holder.once('exit', code => resolve(code)),
  );

  return { holder, exited };
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-lock-'));
  fs.mkdirSync(file('home'));
});

afterEach(() => {
  for (const name of ['step.pid', 'grandchild.pid']) {
    if (fs.existsSync(file(name)) && isRunning(pidIn(name))) {
      process.kill(pidIn(name), 'SIGKILL');
    }
  }

  fs.rmSync(dir, { recursive: true, force: true });
});

describe('e2e-lock.sh', () => {
  it.each([
    { signal: 'SIGTERM', code: 143 },
    { signal: 'SIGHUP', code: 129 },
    { signal: 'SIGINT', code: 130 },
  ] as const)(
    'on $signal, stops the running step and what it started before it releases the lock, and exits $code',
    async ({ signal, code }) => {
      const { holder, exited } = startHolder(SLOW_TO_STOP_STEP);

      await until(
        () =>
          fs.existsSync(file('step.pid')) &&
          fs.existsSync(file('grandchild.pid')),
      );
      holder.kill(signal);

      expect(await exited).toBe(code);
      expect(isRunning(pidIn('step.pid'))).toBe(false);
      expect(isRunning(pidIn('grandchild.pid'))).toBe(false);
      expect(fs.readFileSync(file('lock-while-stopping.txt'), 'utf8')).toMatch(
        /^ios: lock test from /m,
      );
      expect(lockStatus()).toMatch(/^ios: free$/m);
      expect(fs.existsSync(file('after.txt'))).toBe(false);
    },
    20_000,
  );

  it("exits with a failed step's code and releases the lock", async () => {
    const { exited } = startHolder(FAILING_STEP);

    expect(await exited).toBe(3);
    expect(lockStatus()).toMatch(/^ios: free$/m);
    expect(fs.existsSync(file('after.txt'))).toBe(false);
  });
});
