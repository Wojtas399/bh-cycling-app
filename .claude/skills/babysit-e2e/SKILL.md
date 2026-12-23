---
name: babysit-e2e
description: Run the local e2e suite, fix each failure in a loop until the suite is green, then report what broke and what changed.
argument-hint: '[ios|android] [test name]'
disable-model-invocation: true
---

# Babysit e2e

Run the e2e suite on the local devices, fix each failure, and loop until the suite is green on every target platform. The user is away for the whole run: every question you can't settle becomes an **owner call** in the report, and the loop carries on with the rest. The run ends in one short report in chat.

Read `docs/agents/e2e-tests.md` first. Its rules bind every step here. `docs/e2e.md` has the run commands and the Known issues.

## Arguments

- No platform: iOS, then Android. `ios` or `android`: that platform only.
- A test name, such as `weight`: the **scope** is `e2e/tests/<name>.e2e.ts`. Otherwise the scope is the whole suite.

## Roles

- **You are the orchestrator.** You alone run builds and e2e and use the devices. You keep the ledger, commit, and write the report. You diagnose nothing yourself.
- **A fixer** subagent per attempt: it diagnoses one failure and leaves a fix uncommitted.
- **A reviewer** subagent per fix: it judges the diff alone, without the fixer's reasoning.

Start each subagent with the `Agent` tool, one at a time, and wait for it.

Run only on the local devices, "BH e2e iPhone" and `BH_e2e_Pixel`. Expo Simulators and every EAS command bill the user, so they stay out of this skill.

## Ledger

Keep one entry per test and platform: status (`failing`, `flaky`, `fixed`, `owner call`), attempts used, hypotheses tried and why each failed, commit SHAs. The briefs and the report read from it. A test that fails again after it was fixed reopens its entry and keeps its attempt count.

## Categories

Every failure gets exactly one:

- **app**: the test is right and the app breaks behaviour that a spec, an ADR or `CONTEXT.md` defines. Fix the app.
- **test**: the app is right and the test is stale (copy or layout changed on purpose) or fragile (locator, race, missing wait). Fix the test so it checks at least what it checked before.
- **environment**: the build, a device, the seed, staging or the config. No code changes.
- **dispute**: no source says whether the test or the app is right. Becomes an owner call.

## Steps

Builds take over 10 minutes and a suite several: start them with `run_in_background` and wait for them to exit.

1. **Start.** `git status --porcelain --untracked-files=no` must print nothing. If it prints anything, tell the user the tree is dirty and end the run: this is the only stop before work. On `main` or `rc/*`, run `git switch -c fix/e2e-<YYYY-MM-DD>`. Note the untracked files now present: they are the user's, and you leave them alone.

2. **Prepare** each platform: `npm run e2e:check-build -- <platform>`. Whenever a build check, here or inside a run, reports an old build, run `npm run e2e:build:<platform>` and check again.

3. **Run** the scope on each platform in turn. Whole suite: `npm run e2e:<platform>`. One file: `npm run e2e:check-build -- <platform> && npm run e2e:check-cache && npm run e2e:seed && E2E_TELEMETRY_DISABLED=1 npx e2e run --target <platform> e2e/tests/<name>.e2e.ts`. Read `.e2e/report.json` before the next run overwrites it, and add each failure to the ledger.

4. **Work each failing entry**, one at a time:
   1. Rerun its file unchanged, with the one-file command from step 3. If it passes, mark it `flaky` and move on.
   2. Brief a fixer (template below). It returns a category, a cause and, for app or test, an uncommitted diff.
   3. **environment:** apply the one matching remedy: a rebuild, a seed, freeing the device per the Known issues. Rerun the file. If it still fails for an environment reason, the environment is down: stop the loop and go to step 6.
   4. **dispute:** mark it `owner call` with both readings, and move on.
   5. **app or test:** brief a reviewer with the diff. On `REJECT`, discard the attempt.
   6. On `ACCEPT`: if the diff touches anything outside `e2e/` and `docs/`, rebuild the platform. Rerun the file. Green: commit it. Red: discard the attempt.
   7. A discarded attempt counts one. After the third, mark the entry `owner call` with every hypothesis tried, and move on.

   To **discard** an attempt, run `git restore --source=HEAD --staged --worktree` on the files it changed and delete the files it added, so the tree matches the last commit plus the user's untracked files.

5. **Final round**, once no entry is `failing`. If any commit this run touched app code, rebuild every target platform. Run the whole scope on every platform. A failure goes back to step 4. The run is green when a final round passes on every platform with no commit made since it started.

6. **Report**, then end the turn with no build, run or subagent still going.

## Commits

One fix is one commit. The subject says what changed. The body names the test, the platform, the symptom, the cause and the category. Mask the test email in every quote: `sed -E 's/[^ "]+@[^ "]+/<email>/g'`.

When a fix changes an `agent.act` step, the fixer deletes that step's stale file in `.e2e/cache/` and the rerun records it again. Commit the new recording with the fix. Step 3's `e2e:check-cache` must pass on it.

Nothing is pushed and no PR is opened. The user decides that after the report.

## Fixer brief

```markdown
Diagnose one failing e2e test in this repo and leave a fix uncommitted. Read CLAUDE.md, CODING_STANDARDS.md and docs/agents/e2e-tests.md first.

Test: e2e/tests/<name>.e2e.ts, platform <platform>, attempt <n> of 3.
Trace (email masked): <trace.md>
Hypotheses already tried and why each failed: <ledger, or "none">

1. Find the cause. Check the app's intended behaviour in its spec, the ADRs (docs/adr/) and CONTEXT.md.
2. Classify it: app, test, environment or dispute. <paste the Categories section>
3. For app or test, make the smallest fix. A test fix keeps everything the test checked. When the fix rests on a new fact about the platform, put a helper in e2e/support/ and one line in docs/agents/e2e-tests.md, in the same diff. When you change an agent.act step, delete its stale file in .e2e/cache/.
4. Run npx tsc --noEmit, npm run lint and npx jest: all green.
5. Leave the e2e suite, builds, simulators and emulators to the orchestrator. Commit nothing.

Report: category, cause in two sentences, files changed and added, whether docs changed.
```

## Reviewer brief

```markdown
Judge one change to an e2e test or the app in this repo. Read CODING_STANDARDS.md and docs/agents/e2e-tests.md first.

Diff: <git diff, plus the content of added files>

Question: after this diff, does any e2e test check less than before? Checking less includes an assertion removed or loosened (a wider regex, exact text turned partial, a count turned existence), a locator replaced by agent.act, a step skipped, a branch that tolerates the failure, and test.skip or test.fixme. Expected text updated to the app's new copy is not checking less when the app's source shows that copy on purpose.

Reply ACCEPT or REJECT, with one line why.
```

## Report

Short markdown in chat, in the user's language, with no file. Owner calls come first, because they are the user's only work:

1. **Result**: green or not per platform, final rounds run, total time, branch name.
2. **Owner calls**: every commit that touched app code, every docs change, every dispute, every entry that used all 3 attempts (with its hypotheses), and an environment stop.
3. **Fixes**: one line each: SHA, test, platform, cause → change.
4. **Flaky**: tests that passed on an unchanged rerun.
5. **Environment**: rebuilds, seeds and devices freed.
