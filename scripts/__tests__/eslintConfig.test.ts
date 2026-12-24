import projectConfig from '../../eslint.config';
import { ESLint } from 'eslint';

const LINTED_FILE_KINDS = [
  'lib/route.ts',
  'components/Tile.tsx',
  'app/(app)/index.tsx',
  'scripts/generate-icons.js',
  'eslint.config.js',
];

const PROJECT_BANS = ['no-restricted-syntax', 'no-empty'];

async function rulesFor(filePath: string) {
  const config = await new ESLint({
    overrideConfigFile: true,
    baseConfig: projectConfig,
  }).calculateConfigForFile(filePath);

  return Object.fromEntries(
    PROJECT_BANS.map(rule => [rule, config.rules?.[rule]]),
  );
}

const TANSTACK_READ_IMPORT = [
  "import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';",
  '',
  'export { useQueries, useQuery, useQueryClient };',
  '',
].join('\n');

const SENTRY_IMPORT = [
  "import * as Sentry from '@sentry/react-native';",
  "import type { ErrorEvent } from '@sentry/react-native';",
  '',
  'export { Sentry };',
  'export type { ErrorEvent };',
  '',
].join('\n');

const RENDER_IMPORT = [
  "import { render, renderHook, screen } from '@testing-library/react-native';",
  '',
  'export { render, renderHook, screen };',
  '',
].join('\n');

const E2E_TEST_IMPORT = [
  "import { expect, test } from 'e2e';",
  '',
  'export { expect, test };',
  '',
].join('\n');

const REPORT_ERROR_IMPORT = [
  "import { reportError } from './errorReporting';",
  '',
  'export { reportError };',
  '',
].join('\n');

const AGENT_ASSERT = [
  'declare const agent: { assert(goal: string): Promise<void> };',
  '',
  "export const check = () => agent.assert('the Workout is shown');",
  '',
].join('\n');

async function messagesIn(source: string, filePath: string, rule: string) {
  const [result] = await new ESLint({
    overrideConfigFile: true,
    baseConfig: projectConfig,
  }).lintText(source, { filePath });

  return result.messages.filter(({ ruleId }) => ruleId?.endsWith(rule));
}

async function restrictedImportsIn(source: string, filePath: string) {
  const messages = await messagesIn(source, filePath, 'no-restricted-imports');

  return messages.map(({ message }) => message.split(' ')[0]);
}

describe('eslint.config.js', () => {
  it.each(LINTED_FILE_KINDS)(
    'applies every project ban to %s as it does to lib/ TypeScript',
    async filePath => {
      const reference = await rulesFor('lib/route.ts');

      expect(reference['no-restricted-syntax']).toBeDefined();
      expect(await rulesFor(filePath)).toEqual(reference);
    },
  );

  it.each([
    'hooks/home/useUpcomingWorkouts.ts',
    'hooks/useFormTextField.ts',
    'app/(app)/fitness.tsx',
    'lib/intervalsQueries.ts',
  ])(
    'makes %s read Intervals.icu data through useIntervalsRead, not useQuery or useQueries',
    async filePath => {
      expect(await restrictedImportsIn(TANSTACK_READ_IMPORT, filePath)).toEqual(
        ["'useQueries'", "'useQuery'"],
      );
    },
  );

  it.each([
    'hooks/useIntervalsRead.ts',
    'hooks/calendar/useCalendarRange.ts',
    'hooks/__tests__/useRefetchQuery.test.ts',
    'test-utils/__tests__/settle.test.ts',
  ])('lets %s call useQuery and useQueries directly', async filePath => {
    expect(await restrictedImportsIn(TANSTACK_READ_IMPORT, filePath)).toEqual(
      [],
    );
  });

  it.each([
    'lib/queryClient.ts',
    'lib/sentryConfig.ts',
    'hooks/useAuthState.ts',
    'components/Tile.tsx',
    'app/_layout.tsx',
    'hooks/useFormTextField.ts',
  ])(
    'makes %s report errors through lib/errorReporting.ts, not the Sentry SDK',
    async filePath => {
      expect(await restrictedImportsIn(SENTRY_IMPORT, filePath)).toEqual([
        "'@sentry/react-native'",
        "'@sentry/react-native'",
      ]);
    },
  );

  it('lets lib/errorReporting.ts import the Sentry SDK', async () => {
    expect(
      await restrictedImportsIn(SENTRY_IMPORT, 'lib/errorReporting.ts'),
    ).toEqual([]);
  });

  it('applies every project ban to e2e/ and adds the agent.assert ban', async () => {
    const reference = await rulesFor('lib/route.ts');
    const e2e = await rulesFor('e2e/support/locators.ts');

    expect(e2e['no-empty']).toEqual(reference['no-empty']);
    expect(e2e['no-restricted-syntax']).toEqual(
      expect.arrayContaining(reference['no-restricted-syntax']),
    );
    expect(
      await messagesIn(
        AGENT_ASSERT,
        'e2e/tests/probe.e2e.ts',
        'no-restricted-syntax',
      ),
    ).toHaveLength(1);
  });

  it.each([
    'components/__tests__/Probe.test.tsx',
    'app/(app)/__tests__/index.test.tsx',
    'lib/toast/__tests__/Probe.test.tsx',
  ])('bans render and screen in the new render test %s', async filePath => {
    expect(await restrictedImportsIn(RENDER_IMPORT, filePath)).toEqual([
      "'render'",
      "'screen'",
    ]);
  });

  it('lets a hook test import renderHook', async () => {
    expect(
      await restrictedImportsIn(
        RENDER_IMPORT,
        'hooks/__tests__/useProbe.test.ts',
      ),
    ).not.toContain("'renderHook'");
  });

  it('lets a render test from before the ban keep rendering', async () => {
    expect(
      await restrictedImportsIn(
        RENDER_IMPORT,
        'components/__tests__/WorkoutTile.test.tsx',
      ),
    ).toEqual([]);
  });

  it('makes e2e tests import test from the fixtures', async () => {
    expect(
      await restrictedImportsIn(E2E_TEST_IMPORT, 'e2e/tests/probe.e2e.ts'),
    ).toEqual(["'test'"]);
  });

  it.each(['lib/route.ts', 'app/(app)/index.tsx', 'lib/toast/ToastHost.tsx'])(
    'stops %s from reporting errors',
    async filePath => {
      expect(await restrictedImportsIn(REPORT_ERROR_IMPORT, filePath)).toEqual([
        "'reportError'",
      ]);
    },
  );

  it.each([
    'lib/queryClient.ts',
    'lib/renderErrorReport.ts',
    'lib/__tests__/queryClient.test.ts',
  ])('lets %s report errors', async filePath => {
    expect(await restrictedImportsIn(REPORT_ERROR_IMPORT, filePath)).toEqual(
      [],
    );
  });
});
