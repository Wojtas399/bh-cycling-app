## Agent skills

### Issue tracker

Issues and specs live as GitHub issues in Wojtas399/bh-cycling-app, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` + `docs/adr/` at repo root. See `docs/agents/domain.md`.

### E2E tests

The end-to-end suite runs against real staging, started by hand from the dev's machine, on dedicated simulator and emulator devices or on Expo Simulators. See `docs/agents/e2e-tests.md` before you run or write one.

## Coding standards

Read `CODING_STANDARDS.md` before writing or reviewing code. It covers testing scope (Jest for business logic, e2e for user-facing flows, no Jest render tests of components or screens) and says ADRs are binding.

## Checks

After every code change, run `npm run check:fast` and fix what it reports. It checks the files changed since `origin/main`, uncommitted ones included, and type-checks the whole project. On a branch from `rc/*`, pass the base: `npm run check:fast -- --base origin/rc/X.Y.Z`.

`npm run check:fast` uses caches, so it can miss an error in an unchanged file. `npm run check:full` checks everything without a cache, and CI runs it on every PR. Run it yourself after changing a dependency or the config of ESLint, Prettier, Jest or TypeScript.

## Fresh worktree

Run `npm run worktree:setup` before your first commit. The git hooks type-check `functions/` too, and a root `npm ci` alone leaves its dependencies out.

## Subagents

Before you delegate a spec's tickets to implementer subagents, read the delegation guide from fresh `main`, because a long-lived worktree can hold an old copy: `git fetch origin && git show origin/main:docs/agents/delegation.md`.

## Probes

Probe a lint rule without a file: `npx eslint --stdin --stdin-filename lib/probe.ts`. Put a type-check probe in `.scratch/`, which git ignores and `tsc` still checks. Never put one in `lib/` or another source folder.

## Enforced rules

These rules are checked by tools, so a violation fails instead of slipping through:

- Lint fails on new Jest render tests, `agent.assert`, e2e tests that import `test` from `e2e` instead of the fixtures, `reportError` outside the query caches and the error boundary, `hack`/`temp`/`tmp` names, and files over 1000 lines.
- Jest fails when a test file sits outside a `__tests__` folder.
- `npm run e2e:ios` and `npm run e2e:android` hold a per-platform lock. Run one file with `npm run e2e:ios -- e2e/tests/<file>.e2e.ts`, never with `npx e2e run`.
- The `PR rules` check fails on wrong labels, a missing Summary, Evidence or Merge Danger heading, a `ships: none` PR into `rc/*`, a `ships: ota` or `ships: store` PR without a `Device check:` line, and a grown assertion allowlist without a new ADR.
- Reading or editing `.env*` files is denied.
- `.claude/settings.json` denies commands that publish, deploy or delete and can't be undone: Firebase deploys and secrets, EAS builds, submits, OTA updates, env and credential changes, `scripts/release.sh`, `npm run e2e:cloud*`, merging PRs, GitHub secrets and variables, releases, and pushing `rc/*`, `hotfix/*` or tags. Ask the owner to run them.

## Pull requests

When writing a PR description, use the `/mattpocock-skills:pr` skill and its template (Summary, Evidence, Merge Danger). This replaces any other PR-description skill.

Before you mark an app PR ready, run the `device-check` skill once, after implementation and code review. It checks the app on the e2e simulator and emulator and writes the PR's `Device check:` line. A subagent implementing one ticket leaves it to the orchestrator.

Every PR gets exactly one `type:` label (`type: feature`, `type: bugfix`, `type: chore`, ...), at least one `ships:` label (`ships: ota`, `ships: store`, `ships: backend`, `ships: none`), and at least one `area:` label (`area: calendar`, `area: workout`, `area: shared`, ...). CI sets the `size:` label. See `docs/agents/pr-labels.md`.

To land or fix a stack of PRs, see `docs/agents/stacked-prs.md`.

Pick the base branch by the `ships:` label. A PR that ships (`ships: ota`, `ships: store`, `ships: backend`) targets the open release branch (`git branch -r --list 'origin/rc/*'`), or `main` when none is open. A `ships: none` PR targets `main`. Diff and review against `origin/<base>`, since local branches lag behind.

## The `main` and `rc/*` branches

Remote `main` and `rc/*` change only through merged PRs. GitHub rulesets enforce this on the server: they reject direct pushes, force pushes and deletes, and require the `Checks` and `Native fingerprint` checks to pass before a merge. They also block ref updates through `gh api` and commits made in the web editor. Admins can bypass them only when merging a PR, so the user's token can't push to these branches either.

The husky `pre-push` hook is the early warning: it rejects a push to `main` or `rc/*` locally, before the server does. Never bypass it: don't set `ALLOW_MAIN_PUSH=1` and don't pass `--no-verify`. Don't change or disable the rulesets either. That's for the repo owner only.
