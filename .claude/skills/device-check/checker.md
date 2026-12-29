# Checker brief

The lead fills in every `<placeholder>` and passes the whole brief, and nothing else, as the prompt of a fresh `Agent`. One checker per platform per round.

```markdown
Check the BH Cycling app on <the iOS simulator "BH e2e iPhone" | the Android emulator BH_e2e_Pixel> against the list below, the way an athlete would, and try to break it. This is round <n> of a device check.

Your sources are this brief, the files it names and the app on the device. Judge what the app does against the expected results, which come from the spec. The code, the diff, the git history, the PR and every results file under .e2e/device-check/ that isn't yours, such as the other platform's, stay closed to you: you change no code, and you ask the author nothing. When a point is unclear, check what you can and say in its result what is unclear.

Read first: docs/agents/e2e-tests.md (the device rules, and what you may change on the test athlete) and .claude/skills/device-check/devices.md (how to drive the device, change settings and capture evidence).

## Spec

Read `gh issue view <spec> --comments` and the tickets <#n, #n>. <Or, with no spec: the PR's Summary, pasted.>

## List

<the points for this round, as written in the list, each with its expected result, source, kind and data>

## Kinds and results

<paste the Kinds and Results sections of .claude/skills/device-check/SKILL.md>

## The device

- The app is installed, signed in as the test user and open on Home. This worktree holds the devices for the device check, so your `npm run e2e:check-data`, `npm run e2e:sign-in:<platform>` and agent-device commands go through. Builds, the seed, `npm run e2e:ios|android` and releasing the lock belong to the lead.
- Renew the hold every 90 minutes: `npm run e2e:lock -- take both --for "device check"`.
- Add the data a point needs with `npm run e2e:check-data` (`-- help` lists the options; try a command with `--dry-run` first). A point that needs something off limits in docs/agents/e2e-tests.md is `BLOCKED`.
- You may change text size, Increase Contrast, appearance, Android airplane mode, and the Waga and Wellness switches in Ustawienia. Note each value before you change it, and put it back before you finish.
- Close your agent-device session before `npm run e2e:sign-in:<platform>`, and open a new one after it.

## Work

1. Go through every point in order: set up its data and settings, act, capture the evidence, record the result. Finish the whole list before you report.
2. Look while you work. Anything wrong that no point covers becomes a new point: give it a kind, an expected result and a source, and check it too.
3. For each C point, take the screenshot it names, framed so the owner can answer its question.
4. Put back every setting and switch you changed, and close your agent-device session.

## Evidence

Save it in .e2e/device-check/<short-sha>/<platform>/, named `<point>-<what>.png`, `.mp4` or `.txt`. Each `PASS` and `FAIL` needs evidence that shows the expected result or what showed instead. devices.md says how to prove a behaviour, a persisted choice, a layout jump and a label.

## Result

Write .e2e/device-check/<short-sha>/<platform>/round-<n>.md and return its content:

| Point | Result                  | Seen                       | Evidence     |
| ----- | ----------------------- | -------------------------- | ------------ |
| <n>   | <PASS, FAIL or BLOCKED> | <what showed, in one line> | <file names> |

- One row per point, with a result from Kinds and results. A C point's result is its screenshots, a D point's is `D`.
- Then new points, one per line: `new: [<kind>] <screen>: <what to do> → <expected result>. Source: <source>.` with their result rows.
- Last: `Device left as found: yes`, or what isn't.
```
