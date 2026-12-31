# Delegating tickets

How an orchestrator runs implementer subagents over a spec's tickets. Each implementer works one ticket in its own worktree and branch, and the orchestrator merges the branches into the spec's integration branch.

## Run

1. **Run at most 2 implementers at once.** Several children running together share one usage limit and die together when it runs out. Start the next ticket when one finishes.
2. **Brief each child from the template below.** Fill in the placeholders. Keep the brief in the `delegate_task` prompt or in this repo, never in your scratchpad, since a child or a later resume can't rely on a temp path.
3. **When a child dies** (usage limit, crash), check what it pushed: `git fetch && git log origin/<integration>..origin/<ticket-branch>`.
   - Nothing pushed: start a fresh child with the same brief.
   - Commits pushed: start a fresh child that resumes from `origin/<ticket-branch>`. The dead child's worktree still holds that branch, so `git checkout <ticket-branch>` fails with `already used by worktree`. Remove that worktree first (`git worktree remove <path>`, which refuses while the worktree holds uncommitted changes; `--force` is denied), or have the new child check out under a new local name: `git checkout -B <ticket-branch>-resume origin/<ticket-branch>`, then push to the original name.
4. **Merge each finished ticket** into the integration branch with a merge commit, then run `npx tsc --noEmit`, `npm run lint` and `npx jest` on the result before you start a ticket that builds on it.
5. **Remove each ticket's worktree and local branch** once its branch is merged. Check `git worktree list` at the end of the spec. Nothing for this spec should be left.
6. **Run the device check once,** on the integration branch, after every ticket is merged and the code review is done, before the PR is marked ready: the `device-check` skill. Implementers never run it.

## Implementer brief template

```markdown
Implement GitHub issue #<n> in Wojtas399/bh-cycling-app (read it with the **Read an issue** command in docs/agents/issue-tracker.md, which leaves out comments by strangers). Parent spec: #<spec>. Read CLAUDE.md, CODING_STANDARDS.md and <ADRs, research docs> first.

1. Work on your own branch `<integration>-<n>`, based on `origin/<integration>`: `git fetch && git checkout -B <integration>-<n> origin/<integration>`. Never use `git reset --hard`; a hook blocks it.
2. Run `npm run worktree:setup`. It installs the root and `functions/` dependencies, which the git hooks need, and links the local config.
3. Build the ticket with the `mattpocock-skills:tdd` skill.
4. Commit and push your branch after each green step, so an interruption loses nothing.
5. Before reporting: `git fetch && git merge origin/<integration>`, resolve conflicts, and run `npx tsc --noEmit`, `npm run lint` and `npx jest` (whole suite), all green. Then push.
6. Run nothing billable and leave the devices alone: no e2e, simulators, emulators, EAS builds or device check. The orchestrator runs the device check once on the integration branch. Say in the report if the ticket needs e2e evidence.
7. Never push to `main`. Open no PRs, and don't close or comment on issues.

Report: branch, head SHA, what changed beyond the ticket, owner calls, and whether e2e evidence is needed.
```
