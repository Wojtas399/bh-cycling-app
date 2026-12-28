import { loadLocalEnv } from './support/env.ts';
import { isPlatform } from './support/platform.ts';
import { redactSecrets } from './support/redact.ts';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import type { Readable, Writable } from 'node:stream';

const USAGE = 'Usage: e2e/deviceCheckSignIn.ts ios|android';
const OUTPUT = '.e2e/sign-in';

loadLocalEnv();

const secrets = [
  process.env.E2E_USER_EMAIL,
  process.env.E2E_USER_PASSWORD,
  process.env.E2E_UNVERIFIED_USER_EMAIL,
  process.env.E2E_UNVERIFIED_USER_PASSWORD,
  process.env.E2E_INTERVALS_API_KEY,
].flatMap(value => (value ? [value] : []));

function relayRedacted(from: Readable, to: Writable): Promise<void> {
  const lines = createInterface({ input: from, crlfDelay: Infinity });

  lines.on('line', line => to.write(`${redactSecrets(line, secrets)}\n`));

  return new Promise(resolve => lines.once('close', resolve));
}

const [platform, ...extra] = process.argv.slice(2);

if (platform === undefined || !isPlatform(platform) || extra.length > 0) {
  console.error(USAGE);
  process.exit(1);
}

const run = spawn(
  'npx',
  [
    'e2e',
    'run',
    '--config',
    'e2e.device-check.config.ts',
    '--target',
    platform,
  ],
  {
    env: { ...process.env, E2E_TELEMETRY_DISABLED: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  },
);
const relayed = Promise.all([
  relayRedacted(run.stdout, process.stdout),
  relayRedacted(run.stderr, process.stderr),
]);
const exitCode = await new Promise<number>(resolve => {
  run.once('error', error => {
    console.error(`E2E sign-in failed to start e2e: ${error.message}`);
    resolve(1);
  });
  run.once('close', code => resolve(code ?? 1));
});

await relayed;

if (exitCode === 0) {
  process.stdout.write(
    `E2E sign-in: the test athlete is signed in on ${platform}, and the app is open on Home.\n`,
  );
} else {
  console.error(
    `E2E sign-in failed on ${platform}. The trace under ${OUTPUT}/results/ holds the test email: mask it before you quote it.`,
  );
  process.exitCode = exitCode;
}
