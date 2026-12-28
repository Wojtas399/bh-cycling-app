---
name: device-check
description: Check an app PR on the iOS simulator and Android emulator the way an athlete would, fix what breaks, and report what needs the owner. Run it once per app PR, after implementation and code review, right before the PR is marked ready, never per commit. Also when asked to device-check a PR or one platform.
argument-hint: '[PR number] [ios|android]'
---

# Device check

Run the app on the e2e simulator and emulator, go through the change the way an athlete would, try to break it, fix what is broken, and show evidence. The owner is away for the whole run. What only they can settle goes into the report, and the run carries on with the rest.

You are the **lead**: you write the list, build, sign in, fix, commit, clean up and report. A fresh **checker** subagent goes through the list on one platform each round. It never sees the diff or your reasoning, so the author doesn't grade their own work.

Read `docs/agents/e2e-tests.md` first. Its rules bind every step. `docs/e2e.md` has the details of the lock, the build check, sign-in, check data and the seed. [devices.md](devices.md) has the device commands.

## Who runs it

- The agent leading an app PR runs it once, after implementation and code review, before `gh pr ready`. An orchestrator runs it once on the spec's integration branch. A subagent implementing one ticket leaves it to the orchestrator.
- The owner runs it by hand, such as `/device-check 655` or `/device-check android`.

## Arguments

- A PR number: check that PR, open or merged. Without one: the PR of the current branch, or the branch itself when it has no PR yet.
- `ios` or `android`: that platform only. Without one: both, even for a small change.

## Kinds

Every point on the list has one kind:

| Kind                            | What it is                                                               | Settled by                                    |
| ------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------- |
| A. Behaviour                    | What the app does                                                        | The checker                                   |
| B. Measurable look              | Nothing jumps, nothing is cut off, it holds at the largest text size     | The checker                                   |
| C. Taste                        | Colours, balance, emphasis                                               | The owner, from screenshots the checker takes |
| D. Physical phone or production | Sensors, store builds, production deploys, what the simulator can't show | The owner, from steps in the report           |

## Results

Each A and B point ends with one result:

- `PASS`: the expected result showed. Needs evidence that shows it: a screenshot, a recording or a saved accessibility snapshot. A screenshot of the right screen doesn't prove a behaviour; the evidence shows the result itself, such as the saved value after a relaunch.
- `FAIL`: something else showed. Needs evidence of what showed instead.
- `BLOCKED`: the point couldn't be checked. Needs the reason and what was tried. Never counts as a pass.

C points end with screenshots and the owner's question, D points with the owner's steps.

## Off limits

- EAS builds, Expo Simulators and `npm run e2e:cloud*` bill the owner. Use only "BH e2e iPhone" and `BH_e2e_Pixel`.
- The full e2e suite belongs to `/babysit-e2e`.
- On the test athlete and the test user, the run changes only what `docs/agents/e2e-tests.md` allows a device check. A point that needs something it keeps off limits is `BLOCKED`.
- Screenshots and recordings stay in `.e2e/device-check/`, which git ignores. The repo is public and they show the test email and health data, so they never go into a commit, a PR, an issue or an upload.

## Ledger

`.e2e/device-check/ledger.md` records what the run must undo: the lock, the device settings found, the Waga and Wellness switches found, a demo change in the tree, the branch left to check a merged PR, and each round's commit, build stamp and results file. Write an entry before you make the change, and mark each cleanup step done. A run that crashes or loses its context can still be cleaned up from it.

## Steps

Builds take over 10 minutes per platform. Start them with `run_in_background` and wait for them to exit.

1. **Decide what to check.**
   - First, read `.e2e/device-check/ledger.md`. When it shows a run whose cleanup isn't marked done, finish that cleanup before anything else: take the devices (step 3), do step 9's parts not marked done, then start a new ledger. A demo change it left would make the tree dirty below, and its results would look like a check that holds.
   - Read the PR: `gh pr view [<n>] --json number,state,isDraft,baseRefName,headRefName,mergeCommit,labels,closingIssuesReferences,body`.
   - `git status --porcelain --untracked-files=no` must print nothing. Otherwise end the run and say the tree is dirty.
   - `git fetch origin`, then list the changed files and check out what to check, by the PR's `state`:
     - `OPEN`: `git diff --name-only origin/<base>...HEAD`, in the worktree that has its branch checked out, or check it out with `gh pr checkout <n>`.
     - `MERGED`: its merge commit against the first parent, `git diff --name-only <mergeCommit>^1 <mergeCommit>`, the same for a squash merge. Check it here when `git merge-base --is-ancestor <mergeCommit> HEAD` succeeds. Otherwise write the current branch to the ledger, then `git switch --detach origin/<base>`. A merged PR has no branch for fixes and no line to write: step 8 is skipped, faults go into the report as `FAIL`, and nothing is committed, pushed or edited on it.
     - `CLOSED`: end the run and say it was closed without a merge.
   - When no changed file is a bundle input by the build stamp rule (`isBundleInput` in `e2e/support/buildStamp.ts`), the check isn't needed: report `Device check: not needed, <reason>`, such as "docs and CI only", and end the run.
   - The platforms are the argument's. Without one, check both, unless every changed bundle input belongs to one platform alone (an `*.ios.*` or `*.android.*` file, or code inside a `Platform.OS` branch for one platform). Then check only that one.
   - When `.e2e/device-check/` holds results for an earlier commit, apply [Validity](#validity): it says when they end the run and which points are left to check.

   Apart from an earlier run's cleanup and a switch to a merged PR's base, nothing has changed yet, so a failure here needs no cleanup.

2. **Write the list** by [list.md](list.md), before you open the app. Save it to `.e2e/device-check/<short-sha>/list.md`. It's done when every acceptance criterion that shows in the app, every screen the change reaches and the standing list at its depth each have a point with an expected result, its source, its kind and its platforms.

3. **Take the devices.**
   - A worktree on an older branch runs e2e scripts that don't know the shared lock, so the lock's status alone can miss a run. Look for every user of the devices:

     ```sh
     npm run e2e:lock -- status
     ps -axo pid=,etime=,command= | grep -E 'e2e-(run|build|sign-in)\.sh|e2e run|e2e/(seed|checkData)\.ts|BH e2e iPhone|BH_e2e_Pixel' | grep -v -E 'grep|qemu-system'
     npx agent-device device status
     ```

     `lsof -a -d cwd -Fn -p <pid>` names a process's worktree. A holder, a process or a device claim that this run didn't start, from any worktree, means wait. Leave it running, and look again every 5 minutes. After 2 hours, end the run and report who holds the devices.

   - Take both platforms, even for a run on one, because a run on the other platform would reseed the athlete under you: `npm run e2e:lock -- take both --for "device check"`. When it refuses, wait as above.
   - The hold frees itself after 2 hours without a take, build, run or sign-in from this worktree. Take it again at the start of every round, and whenever 90 minutes have passed since the last of those.

   From here on, every failure and every stop goes through step 9.

4. **Record the device settings.** On each platform of the run, boot the device if it isn't running, then read text size, Increase Contrast, appearance and, on Android, airplane mode with the commands in [devices.md](devices.md#settings). Write the values to the ledger before anything changes them.

5. **Build.** Close any device session of this run first. Run `npm run e2e:check-build -- <platform>`. When it reports another build or none, run `npm run e2e:build:<platform>` and check again. A failed build is the change's or the environment's, by [Change or environment](#change-or-environment):
   - The change's: add the point `[A] <platform> app: build, open and sign in → it builds and opens signed in on Home. Source: standing list.` with the result `FAIL` and the build log as evidence, and go to step 8.
   - The environment's: apply the matching remedy from Known issues in `docs/e2e.md` once. If it fails again, the environment is down: clean up (step 9) and report. The check didn't complete, so the PR stays as it is.

6. **Sign in** on the platform about to be checked: `npm run e2e:sign-in:<platform>` clears the app's data and leaves it signed in on Home. The first time, open Ustawienia and write the state of the Waga and Wellness switches under Funkcje to the ledger. They belong to the test user, so one reading serves both platforms. A sign-in that fails, or an app that crashes on launch, is the change's or the environment's, as a build is in step 5. A sign-in that fails twice for the environment is an environment stop.

7. **Check.** Run the platforms one after the other, iOS first, because they share the seed and the test account. For each platform, sign in (step 6), then start a fresh checker with the `Agent` tool, briefed by [checker.md](checker.md), and wait for it.
   - Before each checker, look for other users of the devices again, as in step 3. An older branch's build replaces the app without touching the shared stamp, so the build check can't see it, but it leaves a `build-stamp-<platform>.txt` in its own worktree. One newer than your build means the app on the device is no longer yours: wait until nothing else runs, then rebuild (step 5).

     ```sh
     git worktree list --porcelain | awk '/^worktree /{print $2}' | while read -r wt; do find "$wt/.e2e" -maxdepth 1 -name 'build-stamp-<platform>.txt' -newer ~/.local/state/bh-cycling-app/e2e/build-stamp-<platform>.json 2>/dev/null; done
     ```

   - Round 1 gets the whole list. A later round gets the points that failed and the points the fixes could affect.
   - Fill in only the brief's placeholders. Add nothing about what you changed, how the code works or what you suspect is broken.
   - Read its results file. Give each new point it found a kind and add it to the list.
   - A checker that dies or returns no results: start one fresh checker for the points with no result. If that fails too, those points are `BLOCKED`.
   - A state the test athlete can't produce, even with check data, may be checked on demo data: an uncommitted change that fakes the state, such as a hard-coded value. Note it in the ledger, rebuild, check those points, then discard the change (`git restore` the files it changed and delete the ones it added) and rebuild. Those results say "checked on demo data".

8. **Fix**, while any A or B point is `FAIL`. A merged PR skips this step: its `FAIL` points go into the report, and the run goes on to step 9.
   - Fix by yourself a departure from the spec, an ADR or `CONTEXT.md`, and an obvious fault: a crash, a blank screen, text cut off, content that jumps, a control with no label, "undefined" or "NaN" on screen. When no source settles what is right, the point becomes an owner decision with both readings, and the code stays.
   - Make all fixes of the round together. One fault is one commit on the PR's branch: the subject says what changed, the body names the point, the platform and the symptom. A fix that changes logic gets a Jest test (`CODING_STANDARDS.md`).
   - Run `npx tsc --noEmit`, `npm run lint` and `npx jest`, all green. A fix you can't make green: revert its commit, and the point goes to the owner with what you tried.
   - Rebuild each platform the fixes reach (step 5), then run step 7 again.
   - Stop after 3 rounds. A point still `FAIL` goes to the owner with every fix tried.

9. **Clean up**, always once you hold the devices: after the last round, after a failure and after a stop. Do each part even when an earlier part failed, in this order:
   1. Put the Waga and Wellness switches back to the ledger's values. Sign in first (step 6) if the app isn't signed in.
   2. Close this run's device sessions. Leave the devices running.
   3. Put the device settings back to the ledger's values ([devices.md](devices.md#settings)).
   4. Discard a demo change still in the tree.
   5. `npm run e2e:check-data -- remove`.
   6. `npm run e2e:seed`. It runs before the release, because once the hold is gone another worktree may take the devices, and the seed would then change the athlete under its check.
   7. `npm run e2e:lock -- release both`.
   8. Switch back to the branch the ledger names, when step 1 left it to check a merged PR.

   A part that fails twice goes first in the report, with the command that finishes it. When `remove` or the seed fails twice, release anyway: the next seed, from any worktree and on any day, writes back the Wellness values check data changed and removes the check data.

10. **Report** in chat (below). The check is **complete** when a checker gave every A and B point on the list a result on every platform of the run. A `BLOCKED` result counts, a missing one doesn't.
    - A merged PR: report only. Push nothing, and edit nothing on the PR.
    - Otherwise push the fix commits. A complete check writes the PR text into the PR's Evidence section with `gh pr edit <n> --body-file <file>`, replacing an older `Device check:` line. With no PR yet, put the PR text in the report. An incomplete check, such as one ended by an environment stop, writes no line.
    - `gh pr ready <n>` needs a complete check with no A or B point `FAIL`. Then run it when the PR is a draft. C, D and `BLOCKED` points wait for the owner without holding it back.
    - Otherwise the PR stays as it is. The report says first why: what left the check incomplete, or which points are still `FAIL`, and whether the PR is already ready.

## Change or environment

A failed build, a failed sign-in and a crash on launch are the change's fault when something points at the change. Then they are a `FAIL` to fix in step 8, never an environment stop:

- The build log, the type check or the crash names a file, module, dependency or setting in the changed files from step 1.
- The app builds and then crashes, shows an error screen or doesn't reach Home on launch or at sign-in, on a path a changed file reaches.

They are the environment's when nothing points at the change: Xcode, CocoaPods, Gradle or npm failing to fetch or cache, a device that won't boot or take the install, adb offline, a full disk, staging, Firebase or Intervals.icu not answering, or a Known issue in `docs/e2e.md`. When neither fits, treat it as the environment's and quote the error in the report.

## Validity

- A result belongs to the commit it was checked on and to that commit's build stamp: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON e2e/buildStamp.ts print`, saved in the ledger and the results file. It holds while the stamp is the same. A later commit to docs, tests or other files outside the bundle leaves it valid, and the PR line keeps its commit.
- When the current stamp matches, the earlier results end the run without the devices only when they cover every platform of this run and give every A and B point on the list a result. Report them as they are. Otherwise check only what is missing: the platforms with no results, and the points with no result.
- After a change to app code, repeat only the points that change could affect. Find them from the bundle inputs changed since the checked commit: `git diff --name-only <sha>..HEAD`. The PR line then names the new commit, and the points carried over keep their evidence in the older commit's folder.

## Report

Short markdown in chat, in the owner's language, with no file. First line: the commit checked, the result per platform, the rounds run, and whether the PR is ready or in draft. Then five parts, in this order, the owner's first:

1. **Taste:** each C point as a two-column table, iOS and Android side by side, with Markdown images by absolute path into `.e2e/device-check/`, and a question the owner can answer with "OK" or "not OK". Only the current state, no "before" pictures.
2. **Phone, production and blocked:** each D point and each `BLOCKED` point, with the owner's steps and why it is theirs.
3. **Decisions:** what no source settles, with both readings, and each point still `FAIL` after 3 rounds, with the fixes tried.
4. **Faults fixed:** one line each: commit, point, platform, symptom → change.
5. **Passes:** one line each, linked to its evidence.

## PR text

Text only, never a picture:

```text
Device check: <short-sha>, iOS 12/12, Android 11/12
```

- Write the line on its own, with no bullet, backticks or text after the counts: the PR rules check matches the whole line (`docs/agents/pr-labels.md`).
- The counts are passed points over the A and B points on the list. A run on one platform names only that platform.
- Below the line, list each A or B point that didn't pass, and what is left for the owner: the C, D and decision points, one line each.
- A PR that doesn't change the app gets `Device check: not needed, <reason>`.
