import { spawnSync } from 'child_process';
import * as path from 'path';

const REPO_ROOT = path.join(__dirname, '..', '..');

const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/;

function repoFiles() {
  const result = spawnSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard'],
    { cwd: REPO_ROOT, encoding: 'utf8' },
  );

  if (result.status !== 0) {
    throw new Error(`git ls-files failed: ${result.stderr}`);
  }

  return result.stdout.split('\n').filter(Boolean);
}

describe('test file location', () => {
  it('keeps every test file inside a __tests__ folder', () => {
    const stray = repoFiles().filter(
      file => TEST_FILE.test(file) && !file.split('/').includes('__tests__'),
    );

    expect(stray).toEqual([]);
  });
});
