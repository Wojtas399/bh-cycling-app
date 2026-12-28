const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');

const REQUIRED_HEADINGS = ['## Summary', '## Evidence', '## Merge Danger'];

const SIZE_TIERS = [
  { label: 'size: tiny', max: 10 },
  { label: 'size: small', max: 100 },
  { label: 'size: medium', max: 500 },
  { label: 'size: large', max: 1000 },
  { label: 'size: huge', max: Infinity },
];

const GENERATED_PATH = /(^|\/)package-lock\.json$|^\.idea\//;

const NEW_ADR = /^docs\/adr\/\d{4}-[^/]+\.md$/;

const ASSERTION_CONFIGS = ['eslint.config.js', 'functions/eslint.config.js'];

const TYPED_MODULE = 'lib/typed.ts';

const COMMENT_CHECK = 'scripts/check-no-comments.js';

const ASSERTIONS_OFF =
  /['"]@typescript-eslint\/consistent-type-assertions['"]\s*:\s*['"]off['"]/g;

const FILES_ARRAY = /files\s*:\s*\[([^\]]*)\]/g;

const STRING_LITERAL = /['"]([^'"]+)['"]/g;

function withPrefix(labels, prefix) {
  return labels.filter(label => label.startsWith(prefix));
}

function labelProblems(labels) {
  const problems = [];
  const counts = {
    type: withPrefix(labels, 'type:').length,
    ships: withPrefix(labels, 'ships:').length,
    area: withPrefix(labels, 'area:').length,
  };

  if (counts.type !== 1) {
    problems.push(`Needs exactly one type: label, found ${counts.type}.`);
  }

  if (counts.ships === 0) {
    problems.push('Needs at least one ships: label.');
  }

  if (counts.area === 0) {
    problems.push('Needs at least one area: label.');
  }

  if (labels.includes('ships: none') && counts.ships > 1) {
    problems.push('ships: none must be the only ships: label.');
  }

  return problems;
}

function changedLines(numstat) {
  return numstat
    .split('\n')
    .filter(Boolean)
    .map(line => line.split('\t'))
    .filter(([, , file]) => !GENERATED_PATH.test(file))
    .reduce(
      (sum, [added, deleted]) =>
        sum + (Number(added) || 0) + (Number(deleted) || 0),
      0,
    );
}

function sizeLabelFor(lines) {
  return SIZE_TIERS.find(tier => lines <= tier.max).label;
}

function sizeLabelChange(labels, expected) {
  const sizes = withPrefix(labels, 'size:');

  return {
    add: sizes.includes(expected) ? [] : [expected],
    remove: sizes.filter(size => size !== expected),
  };
}

function baseProblems(labels, base) {
  if (labels.includes('ships: none') && base.startsWith('rc/')) {
    return [`A ships: none PR must not target ${base}. Use main.`];
  }

  return [];
}

function bodyProblems(body) {
  const lines = (body ?? '').split(/\r?\n/).map(line => line.trim());

  return REQUIRED_HEADINGS.filter(heading => !lines.includes(heading)).map(
    heading =>
      `PR body is missing "${heading}". Write it with the /mattpocock-skills:pr template.`,
  );
}

const APP_SHIPS = ['ships: ota', 'ships: store'];

const DEVICE_CHECK_RUN =
  /^Device check: [0-9a-f]{7,40}, (?:iOS \d+\/\d+(?:, Android \d+\/\d+)?|Android \d+\/\d+)$/;

const DEVICE_CHECK_SKIPPED = /^Device check: not needed, (?!<[^>]*>$)\S/;

const DEVICE_CHECK_NO_REASON =
  /^Device check: not needed(?:,\s*(?:<[^>]*>)?)?$/;

const HTML_COMMENT = /<!--[\s\S]*?(?:-->|$)/g;

function deviceCheckProblems(labels, body) {
  if (!labels.some(label => APP_SHIPS.includes(label))) {
    return [];
  }

  const lines = (body ?? '')
    .replace(HTML_COMMENT, '')
    .split(/\r?\n/)
    .map(line => line.trim());

  if (
    lines.some(
      line => DEVICE_CHECK_RUN.test(line) || DEVICE_CHECK_SKIPPED.test(line),
    )
  ) {
    return [];
  }

  if (lines.some(line => DEVICE_CHECK_NO_REASON.test(line))) {
    return [
      'A device check that is not needed still needs a reason: "Device check: not needed, <reason>".',
    ];
  }

  return [
    'An app PR needs a device check line in its description: "Device check: <SHA>, iOS 12/12, Android 11/12" (or one platform only), or "Device check: not needed, <reason>".',
  ];
}

function assertionAllowlist(source) {
  const files = new Set();

  for (const off of source.matchAll(ASSERTIONS_OFF)) {
    const before = source.slice(0, off.index);
    const arrays = [...before.matchAll(FILES_ARRAY)];
    const nearest = arrays.at(-1);

    if (nearest) {
      for (const [, file] of nearest[1].matchAll(STRING_LITERAL)) {
        files.add(file);
      }
    }
  }

  return [...files].sort();
}

function typedExports(source) {
  const names = source.matchAll(
    /^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/gm,
  );

  return [...names].map(match => match[1]).sort();
}

function neverDisabledRules(source) {
  const list = source.match(/const NEVER_DISABLED_RULES\s*=\s*\[([^\]]*)\]/);

  return list
    ? [...list[1].matchAll(STRING_LITERAL)].map(match => match[1]).sort()
    : [];
}

function added(before, after) {
  return after.filter(item => !before.includes(item));
}

function adrGateProblems(read, addedFiles) {
  if (addedFiles.some(file => NEW_ADR.test(file))) {
    return [];
  }

  const problems = [];

  for (const config of ASSERTION_CONFIGS) {
    const grown = added(
      assertionAllowlist(read('base', config)),
      assertionAllowlist(read('head', config)),
    );

    if (grown.length > 0) {
      problems.push(
        `${config} lets ${grown.join(', ')} use type assertions. That needs a new ADR in docs/adr/ (ADR 0014).`,
      );
    }
  }

  const wrappers = added(
    typedExports(read('base', TYPED_MODULE)),
    typedExports(read('head', TYPED_MODULE)),
  );

  if (wrappers.length > 0) {
    problems.push(
      `${TYPED_MODULE} gains ${wrappers.join(', ')}. A new wrapper needs a new ADR in docs/adr/ (ADR 0014).`,
    );
  }

  const dropped = added(
    neverDisabledRules(read('head', COMMENT_CHECK)),
    neverDisabledRules(read('base', COMMENT_CHECK)),
  );

  if (dropped.length > 0) {
    problems.push(
      `${COMMENT_CHECK} no longer guards ${dropped.join(', ')}. That needs a new ADR in docs/adr/ (ADR 0014).`,
    );
  }

  return problems;
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' });
}

function fileAt(commit, file) {
  try {
    return git(['show', `${commit}:${file}`]);
  } catch {
    return '';
  }
}

function main() {
  const { pull_request: pr } = JSON.parse(
    readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'),
  );
  const baseCommit = 'HEAD^1';
  const labels = pr.labels.map(label => label.name);
  const addedFiles = git([
    'diff',
    '--name-only',
    '--diff-filter=A',
    baseCommit,
    'HEAD',
  ])
    .split('\n')
    .filter(Boolean);
  const read = (side, file) =>
    fileAt(side === 'base' ? baseCommit : 'HEAD', file);

  const problems = [
    ...labelProblems(labels),
    ...baseProblems(labels, pr.base.ref),
    ...bodyProblems(pr.body),
    ...deviceCheckProblems(labels, pr.body),
    ...adrGateProblems(read, addedFiles),
  ];

  if (problems.length === 0) {
    console.log('PR rules pass.');
    return;
  }

  for (const problem of problems) {
    console.error(`::error::${problem}`);
  }

  process.exitCode = 1;
}

if (require.main === module) {
  main();
}

module.exports = {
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
};
