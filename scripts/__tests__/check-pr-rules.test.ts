import {
  adrGateProblems,
  assertionAllowlist,
  baseProblems,
  bodyProblems,
  changedLines,
  deviceCheckProblems,
  labelProblems,
  neverDisabledRules,
  sizeLabelChange,
  sizeLabelFor,
  typedExports,
} from '../check-pr-rules';
import * as fs from 'fs';
import * as path from 'path';

const REPO_ROOT = path.join(__dirname, '..', '..');

function repoFile(file: string) {
  return fs.readFileSync(path.join(REPO_ROOT, file), 'utf8');
}

const VALID_LABELS = ['type: chore', 'ships: none', 'area: tooling'];

const VALID_BODY =
  '## Summary\n\nx\n\n## Evidence\n\ny\n\n## Merge Danger\n\nz\n';

describe('labelProblems', () => {
  it('passes one type, a ships and an area label', () => {
    expect(labelProblems(VALID_LABELS)).toEqual([]);
  });

  it('allows several ships and area labels', () => {
    expect(
      labelProblems([
        'type: feature',
        'ships: ota',
        'ships: backend',
        'area: workout',
        'area: shared',
      ]),
    ).toEqual([]);
  });

  it('reports every missing group', () => {
    expect(labelProblems([])).toHaveLength(3);
  });

  it('reports two type labels', () => {
    expect(labelProblems([...VALID_LABELS, 'type: docs'])).toEqual([
      'Needs exactly one type: label, found 2.',
    ]);
  });

  it('reports ships: none next to another ships label', () => {
    expect(labelProblems([...VALID_LABELS, 'ships: ota'])).toEqual([
      'ships: none must be the only ships: label.',
    ]);
  });
});

describe('size', () => {
  it.each([
    [0, 'size: tiny'],
    [10, 'size: tiny'],
    [11, 'size: small'],
    [100, 'size: small'],
    [101, 'size: medium'],
    [500, 'size: medium'],
    [501, 'size: large'],
    [1000, 'size: large'],
    [1001, 'size: huge'],
  ])('labels %i changed lines as %s', (lines, label) => {
    expect(sizeLabelFor(lines)).toBe(label);
  });

  it('counts additions and deletions but skips generated files', () => {
    const numstat = [
      '10\t5\tlib/a.ts',
      '300\t200\tpackage-lock.json',
      '7\t0\tfunctions/package-lock.json',
      '3\t3\t.idea/workspace.xml',
      '-\t-\tassets/icon.png',
      '1\t1\tdocs/x.md',
    ].join('\n');

    expect(changedLines(numstat)).toBe(17);
  });

  it('adds the size label to a PR without one', () => {
    expect(sizeLabelChange(VALID_LABELS, 'size: small')).toEqual({
      add: ['size: small'],
      remove: [],
    });
  });

  it('swaps a size label from the wrong tier', () => {
    expect(
      sizeLabelChange([...VALID_LABELS, 'size: large'], 'size: medium'),
    ).toEqual({ add: ['size: medium'], remove: ['size: large'] });
  });

  it('keeps the right size label and drops the extra ones', () => {
    expect(
      sizeLabelChange(['size: tiny', 'size: small'], 'size: small'),
    ).toEqual({ add: [], remove: ['size: tiny'] });
  });

  it('changes nothing when the size label is right', () => {
    expect(sizeLabelChange(['size: huge'], 'size: huge')).toEqual({
      add: [],
      remove: [],
    });
  });
});

describe('baseProblems', () => {
  it('rejects a ships: none PR into a release branch', () => {
    expect(baseProblems(VALID_LABELS, 'rc/0.3.0')).toEqual([
      'A ships: none PR must not target rc/0.3.0. Use main.',
    ]);
  });

  it.each(['main', 'feat/stack-bottom'])(
    'allows a ships: none PR into %s',
    base => {
      expect(baseProblems(VALID_LABELS, base)).toEqual([]);
    },
  );

  it('allows a shipping PR into a release branch', () => {
    expect(baseProblems(['ships: ota'], 'rc/0.3.0')).toEqual([]);
  });
});

describe('bodyProblems', () => {
  it('passes a body with all three headings', () => {
    expect(bodyProblems(VALID_BODY)).toEqual([]);
  });

  it('accepts CRLF line endings from the web editor', () => {
    expect(bodyProblems(VALID_BODY.replace(/\n/g, '\r\n'))).toEqual([]);
  });

  it('reports each missing heading', () => {
    expect(bodyProblems('## Summary\n\nx\n')).toEqual([
      'PR body is missing "## Evidence". Write it with the /mattpocock-skills:pr template.',
      'PR body is missing "## Merge Danger". Write it with the /mattpocock-skills:pr template.',
    ]);
  });

  it('does not count a heading of another level', () => {
    expect(
      bodyProblems(VALID_BODY.replace('## Evidence', '### Evidence')),
    ).toHaveLength(1);
  });

  it('reports all headings for an empty body', () => {
    expect(bodyProblems(null)).toHaveLength(3);
  });
});

const MISSING_DEVICE_CHECK =
  'An app PR needs a device check line in its description: "Device check: <SHA>, iOS 12/12, Android 11/12" (or one platform only), or "Device check: not needed, <reason>".';

describe('deviceCheckProblems', () => {
  it.each(['ships: ota', 'ships: store'])(
    'asks a %s PR without the line for one of both forms',
    ships => {
      expect(deviceCheckProblems([ships], VALID_BODY)).toEqual([
        MISSING_DEVICE_CHECK,
      ]);
    },
  );

  it('asks a PR that ships ota and backend for the line', () => {
    expect(
      deviceCheckProblems(['ships: ota', 'ships: backend'], VALID_BODY),
    ).toEqual([MISSING_DEVICE_CHECK]);
  });

  it.each([[['ships: backend']], [['ships: none']], [[]]])(
    'lets a PR labelled %j go without the line',
    labels => {
      expect(deviceCheckProblems(labels, VALID_BODY)).toEqual([]);
    },
  );

  it.each([
    'Device check: 8e3889cb, iOS 12/12, Android 11/12',
    'Device check: 8e3889cb, iOS 12/12',
    'Device check: 8e3889cb, Android 11/12',
    'Device check: 8e3889cb4f2a1d0e9c7b6a5f4e3d2c1b0a9f8e7d, iOS 3/12, Android 14/12',
    'Device check: not needed, only copy in a toast changed',
  ])('accepts "%s"', line => {
    expect(
      deviceCheckProblems(['ships: ota'], `${VALID_BODY}\n${line}\n`),
    ).toEqual([]);
  });

  it.each(['Device check: not needed', 'Device check: not needed,  '])(
    'asks "%s" for a reason',
    line => {
      expect(
        deviceCheckProblems(['ships: ota'], `${VALID_BODY}\n${line}\n`),
      ).toEqual([
        'A device check that is not needed still needs a reason: "Device check: not needed, <reason>".',
      ]);
    },
  );

  it.each([
    'Device check: done',
    'Device check: 8e3889cb',
    'Device check: 8e3889cb, iOS passed',
    'Device check: main, iOS 12/12',
  ])('does not accept "%s"', line => {
    expect(
      deviceCheckProblems(['ships: ota'], `${VALID_BODY}\n${line}\n`),
    ).toEqual([MISSING_DEVICE_CHECK]);
  });

  it.each([
    'Device check: not needed, <reason>',
    'Device check: not needed, <docs and CI only>',
  ])('asks "%s" for a real reason instead of a placeholder', line => {
    expect(
      deviceCheckProblems(['ships: ota'], `${VALID_BODY}\n${line}\n`),
    ).toEqual([
      'A device check that is not needed still needs a reason: "Device check: not needed, <reason>".',
    ]);
  });

  it.each([
    '<!-- Device check: 8e3889cb, iOS 12/12, Android 11/12 -->',
    '<!--\nDevice check: 8e3889cb, iOS 12/12, Android 11/12\n-->',
    '<!-- Fill in after the run:\nDevice check: not needed, docs only',
  ])('does not accept a line hidden in an HTML comment: %j', hidden => {
    expect(
      deviceCheckProblems(['ships: ota'], `${VALID_BODY}\n${hidden}\n`),
    ).toEqual([MISSING_DEVICE_CHECK]);
  });

  it('accepts the line after a closed HTML comment', () => {
    const body = `${VALID_BODY}\n<!-- the device check -->\nDevice check: 8e3889cb, iOS 12/12\n`;

    expect(deviceCheckProblems(['ships: ota'], body)).toEqual([]);
  });

  it('finds the line in a body with CRLF line endings', () => {
    const body = `${VALID_BODY}\nDevice check: 8e3889cb, iOS 12/12\n`;

    expect(
      deviceCheckProblems(['ships: store'], body.replace(/\n/g, '\r\n')),
    ).toEqual([]);
  });
});

describe('the ADR gate parsers read the real files', () => {
  it('finds the root assertion allowlist', () => {
    expect(assertionAllowlist(repoFile('eslint.config.js'))).toEqual([
      'lib/typed.ts',
      'test-utils/**',
    ]);
  });

  it('finds the functions assertion allowlist', () => {
    expect(assertionAllowlist(repoFile('functions/eslint.config.js'))).toEqual([
      'test-utils/**',
    ]);
  });

  it('finds the never-disabled rules', () => {
    expect(
      neverDisabledRules(repoFile('scripts/check-no-comments.js')),
    ).toEqual(['@typescript-eslint/consistent-type-assertions']);
  });
});

describe('typedExports', () => {
  it('finds every exported function, generator, constant and class by name, but no type or local function', () => {
    const source = [
      'export function pick() {}',
      'export async function readJson() {}',
      'export function* walk() {}',
      'export const cast = 1;',
      'export let mutable = 2;',
      'export class Box {}',
      'export type Entry = [string, unknown];',
      'function helper() {}',
    ].join('\n');

    expect(typedExports(source)).toEqual([
      'Box',
      'cast',
      'mutable',
      'pick',
      'readJson',
      'walk',
    ]);
  });
});

describe('adrGateProblems', () => {
  const BASE: Record<string, string> = {
    'eslint.config.js': repoFile('eslint.config.js'),
    'functions/eslint.config.js': repoFile('functions/eslint.config.js'),
    'lib/typed.ts': repoFile('lib/typed.ts'),
    'scripts/check-no-comments.js': repoFile('scripts/check-no-comments.js'),
  };

  function gate(
    headChanges: Record<string, string>,
    addedFiles: string[] = [],
  ) {
    const head = { ...BASE, ...headChanges };

    return adrGateProblems(
      (side: 'base' | 'head', file: string) =>
        (side === 'base' ? BASE : head)[file] ?? '',
      addedFiles,
    );
  }

  it('passes when nothing guarded changes', () => {
    expect(gate({})).toEqual([]);
  });

  it('reports a new path in the root allowlist', () => {
    const head = BASE['eslint.config.js'].replace(
      "files: ['lib/typed.ts', 'test-utils/**']",
      "files: ['lib/typed.ts', 'test-utils/**', 'lib/sneaky.ts']",
    );

    expect(gate({ 'eslint.config.js': head })).toEqual([
      'eslint.config.js lets lib/sneaky.ts use type assertions. That needs a new ADR in docs/adr/ (ADR 0014).',
    ]);
  });

  it('reports a new block that turns assertions off', () => {
    const head = BASE['functions/eslint.config.js'].replace(
      /\]\);\s*$/,
      "  { files: ['src/x.ts'], rules: { '@typescript-eslint/consistent-type-assertions': 'off' } },\n]);\n",
    );

    expect(gate({ 'functions/eslint.config.js': head })).toEqual([
      'functions/eslint.config.js lets src/x.ts use type assertions. That needs a new ADR in docs/adr/ (ADR 0014).',
    ]);
  });

  it('reports a new wrapper in lib/typed.ts', () => {
    const head = `${BASE['lib/typed.ts']}\nexport function cast<T>(value: unknown): T {\n  return value as T;\n}\n`;

    expect(gate({ 'lib/typed.ts': head })).toEqual([
      'lib/typed.ts gains cast. A new wrapper needs a new ADR in docs/adr/ (ADR 0014).',
    ]);
  });

  it('allows a fix inside an existing wrapper', () => {
    const head = BASE['lib/typed.ts'].replace(
      'export async function readJson',
      'export async function  readJson',
    );

    expect(gate({ 'lib/typed.ts': head })).toEqual([]);
  });

  it('reports a rule dropped from the never-disabled list', () => {
    const head = BASE['scripts/check-no-comments.js'].replace(
      "const NEVER_DISABLED_RULES = ['@typescript-eslint/consistent-type-assertions'];",
      'const NEVER_DISABLED_RULES = [];',
    );

    expect(gate({ 'scripts/check-no-comments.js': head })).toEqual([
      'scripts/check-no-comments.js no longer guards @typescript-eslint/consistent-type-assertions. That needs a new ADR in docs/adr/ (ADR 0014).',
    ]);
  });

  it('passes a guarded change that comes with a new ADR', () => {
    const head = `${BASE['lib/typed.ts']}\nexport const cast = 1;\n`;

    expect(
      gate({ 'lib/typed.ts': head }, ['docs/adr/0028-typed-may-cast.md']),
    ).toEqual([]);
  });
});
