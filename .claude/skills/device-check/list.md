# Writing the check list

The list is written before the app is opened. Each expected result comes from the spec, an ADR, `CONTEXT.md` or the standing list below, never from the code, so a wrong implementation can't confirm itself. When no source says what is right, the point becomes an owner decision instead of a guess.

## Sources

1. **Acceptance criteria.** Every criterion that shows in the app becomes a point: from the PR's tickets (`closingIssuesReferences`), their spec (the ticket's Parent section, `gh issue view <n> --comments`), or the PR's Summary when there is no ticket. Criteria about code, tests or docs don't.
2. **Screens the change reaches.** For each changed component or hook, follow its importers until you reach the routes under `app/`: `git grep -l <Name> -- app components hooks`. Each screen reached gets points by the depth rule.
3. **The standing list** below, on each changed screen, at the depth rule's level.

## Depth

The length of the list follows the size of the change:

- **A small change**, a fix or tweak inside one screen: the changed part, the largest text size, and one attempt to break it.
- **A feature**, a new screen, flow or behaviour: the whole standing list on each screen it touches.
- **A shared component or hook**: the whole standing list on its main screen, and a short pass on every other screen that uses it: it renders, and nothing is cut off at the largest text size.

Every depth runs on both platforms, unless step 1 of the skill limited the run.

## Standing list

Source: "standing list". The expected result is this one unless the spec says otherwise.

| Point                | Kind | Expected result                                                                                                                                                          |
| -------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading              | B    | A placeholder or indicator shows, and nothing moves when the data arrives.                                                                                               |
| Empty                | A    | The screen says there is nothing yet. No blank card, and no "undefined", "NaN" or 0 standing in for missing data.                                                        |
| Error                | A    | The screen says in Polish what went wrong and offers a way on. No crash and no blank screen.                                                                             |
| Offline              | A    | As for an error, and data shown before stays. Checked on Android ([devices.md](devices.md#settings)).                                                                    |
| Largest text size    | B    | Nothing is cut off, overlaps or is out of reach by scrolling.                                                                                                            |
| Increase Contrast    | B    | Every text and control stays visible, and the screen takes its high-contrast look where its spec gives one.                                                              |
| Cold start           | B    | Relaunched onto the screen, nothing that has shown moves afterwards.                                                                                                     |
| Return and restart   | A    | A choice or value saved on the screen is still there after leaving and coming back, and after a relaunch.                                                                |
| Break it             | A    | At least one attempt per change: a fast double tap, back out mid-action, rotate, extreme or empty data, offline mid-save. The app stays usable and shows the right data. |
| Screen reader labels | A    | Every control and every image that carries meaning has a Polish label that says what it does, in screen order, in the accessibility tree.                                |

Hearing what VoiceOver or TalkBack say aloud is kind D. List it only when the change is about what they announce.

## Data for a point

Use the seed's data where it fits. Otherwise add check data (`npm run e2e:check-data`, see `docs/e2e.md`), such as an empty day, a long name or an extreme Weight. A state that check data can't produce goes to demo data (step 7 of the skill), or is `BLOCKED` with the reason.

## Point format

```text
<n>. [<kind>] <iOS, Android> <screen>: <what to do> → <expected result>. Source: <#ticket criterion n | spec #n | ADR nnnn | CONTEXT.md "<term>" | standing list>. Data: <seed | the check data command | demo>.
```

- A C point also names the screenshot to take on each platform and the owner's question, such as "Do the three tints read as one family?".
- A D point names the owner's steps on a phone and why it is theirs: a sensor, a store build, production.

## Covered by e2e

A point that a green e2e test already covers on the same app code counts as `PASS`, with the test file named as its evidence, and the checker skips it. It is the same app code when `.e2e/report.json` shows the test passed on that platform, the report is newer than the `builtAt` in the shared `build-stamp-<platform>.json` (`npm run e2e:lock -- status` prints the folder), and `npm run e2e:check-build -- <platform>` passes now. Otherwise the checker checks it on the device.
