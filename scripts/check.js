const { execFileSync, spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');
const FUNCTIONS_FOLDER = 'functions';
const FUNCTIONS_PREFIX = `${FUNCTIONS_FOLDER}/`;
const FAST_CACHE = path.join(REPO_ROOT, '.expo', 'cache', 'check-fast');
const DEFAULT_BASE = 'origin/main';
const LINTED_SOURCE = /\.(?:[cm]?js|jsx|tsx?)$/;

const FULL_STEPS = [
  {
    name: 'eslint',
    command: 'expo',
    args: ['lint', '.', '--no-cache', '--max-warnings', '0'],
  },
  { name: 'lint:rules', command: 'npm', args: ['run', 'lint:rules'] },
  { name: 'prettier', command: 'prettier', args: ['--check', '.'] },
  { name: 'tsc', command: 'tsc', args: ['--noEmit'] },
  { name: 'jest', command: 'jest', args: ['--ci', '--no-cache'] },
  {
    name: 'functions tsc',
    command: 'tsc',
    args: ['--noEmit'],
    folder: FUNCTIONS_FOLDER,
  },
  {
    name: 'functions jest',
    command: 'jest',
    args: ['--ci', '--no-cache'],
    folder: FUNCTIONS_FOLDER,
  },
];

function sourceSteps({ files, label, cacheName, folder }) {
  const sources = files.filter(file => LINTED_SOURCE.test(file));
  const steps = [
    {
      name: `${label}tsc`,
      command: 'tsc',
      args: [
        '--noEmit',
        '--incremental',
        '--tsBuildInfoFile',
        path.join(FAST_CACHE, `${cacheName}.tsbuildinfo`),
      ],
      folder,
    },
  ];

  if (sources.length > 0) {
    steps.push(
      {
        name: `${label}eslint`,
        command: 'eslint',
        args: [
          '--cache',
          '--cache-strategy',
          'content',
          '--cache-location',
          path.join(FAST_CACHE, `${cacheName}.eslintcache`),
          '--max-warnings',
          '0',
          '--no-warn-ignored',
          '--',
          ...sources,
        ],
        folder,
      },
      {
        name: `${label}jest`,
        command: 'jest',
        args: [
          '--ci',
          '--reporters=default',
          '--passWithNoTests',
          '--findRelatedTests',
          ...sources,
        ],
        folder,
      },
    );
  }

  return steps;
}

function fastSteps({ changed, deleted }) {
  const touched = [...changed, ...deleted];

  if (touched.length === 0) {
    return [];
  }

  const isInFunctions = file => file.startsWith(FUNCTIONS_PREFIX);
  const otherFiles = changed.filter(file => !LINTED_SOURCE.test(file));
  const steps = [
    {
      name: 'no effects',
      command: 'bash',
      args: ['scripts/check-no-effects.sh'],
    },
    {
      name: 'no comments',
      command: 'node',
      args: ['scripts/check-no-comments.js'],
    },
  ];

  if (touched.some(file => !isInFunctions(file))) {
    steps.push(
      ...sourceSteps({
        files: changed.filter(file => !isInFunctions(file)),
        label: '',
        cacheName: 'app',
      }),
    );
  }

  if (touched.some(isInFunctions)) {
    steps.push(
      ...sourceSteps({
        files: changed
          .filter(isInFunctions)
          .map(file => file.slice(FUNCTIONS_PREFIX.length)),
        label: 'functions ',
        cacheName: 'functions',
        folder: FUNCTIONS_FOLDER,
      }),
    );
  }

  if (otherFiles.length > 0) {
    steps.push({
      name: 'prettier',
      command: 'prettier',
      args: ['--check', '--ignore-unknown', '--', ...otherFiles],
    });
  }

  return steps;
}

function git(...args) {
  return execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' });
}

function touchedSince(base) {
  const forkPoint = git('merge-base', base, 'HEAD').trim();
  const touched = [
    git('diff', '--name-only', '--no-renames', '-z', forkPoint),
    git('ls-files', '--others', '--exclude-standard', '-z'),
  ].flatMap(output => output.split('\0').filter(Boolean));
  const isPresent = file => existsSync(path.join(REPO_ROOT, file));

  return {
    changed: touched.filter(isPresent),
    deleted: touched.filter(file => !isPresent(file)),
  };
}

function runStep({ name, command, args, folder = '' }, { streamsOutput }) {
  const cwd = path.join(REPO_ROOT, folder);
  const startedAt = performance.now();

  return new Promise(resolve => {
    let output = '';
    const finish = passed =>
      resolve({
        name,
        passed,
        output,
        seconds: (performance.now() - startedAt) / 1000,
      });
    const child = spawn(command, args, {
      cwd,
      env: {
        ...process.env,
        PATH: [path.join(cwd, 'node_modules', '.bin'), process.env.PATH].join(
          path.delimiter,
        ),
      },
      stdio: streamsOutput ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    });
    const collect = chunk => {
      output += chunk;
    };

    child.stdout?.on('data', collect);
    child.stderr?.on('data', collect);
    child.on('error', error => {
      collect(`${error.message}\nRun npm run worktree:setup first.\n`);
      finish(false);
    });
    child.on('close', code => finish(code === 0));
  });
}

function report(results, totalSeconds) {
  const failed = results.filter(result => !result.passed);

  failed.forEach(({ name, output }) =>
    console.error(`\n--- ${name} ---\n${output}`),
  );
  results.forEach(({ name, passed, seconds }) =>
    console.info(`${passed ? 'ok  ' : 'FAIL'} ${name} ${seconds.toFixed(1)} s`),
  );
  console.info(`${totalSeconds.toFixed(1)} s in total`);

  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

async function runFull() {
  const results = [];

  for (const step of FULL_STEPS) {
    console.info(`\n--- ${step.name} ---`);
    results.push(await runStep(step, { streamsOutput: true }));
  }

  return results;
}

function runFast(base) {
  const steps = fastSteps(touchedSince(base));

  if (steps.length === 0) {
    console.info(`Nothing changed since ${base}.`);
  }

  return Promise.all(
    steps.map(step => runStep(step, { streamsOutput: false })),
  );
}

async function main([mode, flag, base = DEFAULT_BASE]) {
  const isFast = mode === 'fast' && (flag === undefined || flag === '--base');
  const isFull = mode === 'full' && flag === undefined;

  if (!isFast && !isFull) {
    console.error('Usage: node scripts/check.js fast [--base <ref>] | full');
    process.exitCode = 2;

    return;
  }

  const startedAt = performance.now();
  const results = await (isFull ? runFull() : runFast(base));

  report(results, (performance.now() - startedAt) / 1000);
}

if (require.main === module) {
  main(process.argv.slice(2));
}

module.exports = { fastSteps };
