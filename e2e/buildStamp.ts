import { SHARED_E2E_DIR, currentWorktree } from './deviceLockStore.ts';
import { buildStamp } from './support/buildStamp.ts';
import { isPlatform } from './support/platform.ts';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import * as v from 'valibot';

const USAGE =
  'Usage: e2e/buildStamp.ts print | write ios|android [stamp] | forget ios|android | check ios|android';

const installedSchema = v.object({
  stamp: v.string(),
  worktree: v.string(),
  builtAt: v.string(),
});

function currentStamp(): string {
  const root = `${currentWorktree()}/`;
  const paths = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    { cwd: root, encoding: 'utf8' },
  )
    .split('\0')
    .filter(path => path && existsSync(`${root}${path}`));

  return buildStamp(
    paths.map(path => ({
      path,
      content: readFileSync(`${root}${path}`, 'latin1'),
    })),
  );
}

function stampFile(platform: string): string {
  if (!isPlatform(platform)) {
    throw new Error(USAGE);
  }

  return join(SHARED_E2E_DIR, `build-stamp-${platform}.json`);
}

function readInstalled(file: string) {
  if (!existsSync(file)) return null;

  const parsed = v.safeParse(
    installedSchema,
    JSON.parse(readFileSync(file, 'utf8')),
  );

  return parsed.success ? parsed.output : null;
}

const [command, platform = '', pending] = process.argv.slice(2);

if (command === 'print') {
  process.stdout.write(`${currentStamp()}\n`);
} else if (command === 'write') {
  const file = stampFile(platform);
  const draft = `${file}.${process.pid}.pending`;
  const installed = {
    stamp: pending ?? currentStamp(),
    worktree: currentWorktree(),
    builtAt: new Date().toISOString(),
  };

  mkdirSync(SHARED_E2E_DIR, { recursive: true });
  writeFileSync(draft, `${JSON.stringify(installed, null, 2)}\n`);
  renameSync(draft, file);
} else if (command === 'forget') {
  rmSync(stampFile(platform), { force: true });
} else if (command === 'check') {
  const installed = readInstalled(stampFile(platform));

  if (installed?.stamp !== currentStamp()) {
    console.error(
      installed === null
        ? `E2E build check failed: no finished ${platform} build is on the shared e2e device. Run npm run e2e:build:${platform} first.`
        : `E2E build check failed: the ${platform} build on the shared e2e device, built from ${installed.worktree} at ${installed.builtAt}, bundles other app code than this worktree. Run npm run e2e:build:${platform} first.`,
    );
    process.exitCode = 1;
  } else {
    process.stdout.write(
      `E2E build check: the ${platform} build on the shared e2e device, built from ${installed.worktree}, matches this worktree's app code.\n`,
    );
  }
} else {
  throw new Error(USAGE);
}
