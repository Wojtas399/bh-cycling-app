---
name: security-audit
description: Attack the whole app on paper and in the emulator, not just the current diff, then report the holes that hold up, privately.
disable-model-invocation: true
---

# Security audit

Audit the whole repo at `HEAD` as an attacker would. The built-in `/security-review` covers a branch's diff and skips old code, outdated packages and existing holes. This skill covers those.

The audit is read-only. It ends in one report in chat.

**The repo is public.** An unfixed hole stays in the chat: no issue, PR, commit, branch name or artifact mentions it. Attacks run against the local emulator and the source, and staging, production and Intervals.icu get no traffic from them. A command the deny rules or a hook block stays blocked: list it under checks not run.

## Steps

1. **Start.** `git fetch origin`. Record the `HEAD` SHA and how far it is behind `origin/main`. Read `firestore.rules`, `CONTEXT.md` and every ADR in `docs/adr/` that touches auth, tokens, consent, errors or data. A risk an ADR accepts is **accepted**: it returns only when the code no longer keeps the safeguards that ADR lists.

2. **Run the machine checks.** Keep the output for the finders.
   - **Rules attacks**. The emulator needs JDK 21 or newer (`brew install openjdk@21`, the owner's call), and Android builds stay on 17, so set the path for this command only:

     ```sh
     PATH="$(brew --prefix openjdk@21)/bin:$PATH" firebase emulators:exec --only firestore --project demo-security-audit "node .claude/skills/security-audit/scripts/attack-rules.mjs"
     ```

     The emulator leaves a `firestore-debug.log` in the root: delete it. `.gitignore` is part of the native fingerprint, so the file can't be ignored there.

     First compare the script with `firestore.rules`. When a path or a field in the rules has no attack, name the gap in the report and attack it from a copy of the script in the scratchpad. When JDK 21 is missing, report the check as not run.

   - **Packages:** `npm audit --omit=dev --json` in the root and in `functions/`.
   - **Leaked secrets:** `gh api 'repos/{owner}/{repo}/secret-scanning/alerts?state=open&hide_secret=true'`.
   - **Repo settings:** `gh api 'repos/{owner}/{repo}/rulesets'` and `gh api 'repos/{owner}/{repo}/actions/permissions/workflow'`.

3. **Find.** Start three finders at once with the `Agent` tool, one per attacker below, with the finder brief. Done when all three have returned a verdict for every question of their attacker.

4. **Refute.** Give all findings to one fresh skeptic with the skeptic brief. Drop what it refutes. Check each survivor's code yourself before you report it.

5. **Report**, with the template below.

## Attackers

**Remote stranger.** Has the public Firebase config from the app binary and can create an account.

- Can they read, forge or delete another athlete's token, consent, preferences or account, through the rules or a callable function?
- Does every function in `functions/src/index.ts` check auth, parse its input and act only on the caller's own `uid`?
- Can they reach a function or a write with an unverified email, someone else's email, or an old session?
- Can they skip or forge Health Data Consent on the server?
- Do errors and function logs give away a token, a secret or another athlete's data?
- Can they run up the bill, since functions and Firestore are pay-as-you-go?

**Someone near the device.** Has a malicious app on the same phone, controls the network or the content of the athlete's Intervals.icu calendar, or picks up the phone after sign-out.

- Can another app steal or inject an OAuth redirect or a deep link (`app/+native-intent.tsx`, `hooks/useIntervalsAuth.ts`), including connecting the victim to the attacker's Intervals.icu account?
- Does text from Intervals.icu (Notes, descriptions, names, ids, URLs) reach a link, a request path, a renderer or a native call unchecked?
- What stays on the device after sign-out, account deletion or withdrawn consent: Firestore's offline cache, the query cache, Android backups?
- Do Sentry events, breadcrumbs, console output or toasts carry a token, an email or health data?
- Does every request use HTTPS, and does the token go only to `intervals.icu`?

**Supply chain.** Opens a PR from a fork, owns an npm package or a GitHub Action, or reads the public repo and the app binary.

- Can a fork PR run code with secrets or a write token? Check triggers, `permissions`, `${{ }}` inside `run`, and actions pinned to a movable tag in a job that holds a secret.
- What can someone with `EXPO_TOKEN` or a push to a release branch ship to users, and what stops them?
- Is a secret in the repo, its history, `EXPO_PUBLIC_*`, `app.config.ts`, `eas.json`, `.e2e/cache/` or `docs/`?
- Which `npm audit` advisories sit in code that ships in the app or runs in `functions/`? Name the vulnerable call path. A build-time or unreachable package goes in one summary line.
- Does `.claude/settings.json` leave a path where text an agent reads could make it publish, deploy or leak?

## Finder brief

```markdown
You are auditing a public Expo + Firebase repo for its owner. Inspect only: change no file, send no request to a deployed service. Leave .env files closed. When the source can't settle an attack on sign-in, the rules or a function, prove it on the Firebase emulators under a `demo-` project, from the scratchpad.

Your attacker: <paste the attacker's section>
Accepted risks: <ADR number and one line each>
Machine check output: <the parts for this attacker>

Answer every question from the code, tracing from what the attacker controls to what they gain. Answer with "holds" and the file:line of the safeguard, "finding", or "unknown" and what would settle it, such as a console setting the repo doesn't show. Follow attacks the questions don't list.

For each finding: file:line, the attack step by step, what the attacker gains, severity, the smallest fix.

- HIGH: one athlete reaches another's data or account, or anyone gets a secret or ships code to users.
- MEDIUM: the same with a realistic precondition, or real cost to the owner.
- LOW: hardening with a named attack it would stop.
```

## Skeptic brief

```markdown
Try to refute each security finding below against the code in this repo. Inspect only. Leave .env files closed.

Findings: <findings, without the finder's severity>

Rebuild each attack from the code. Look for the safeguard the finder missed: the rules, a framework default (read the installed version in node_modules), an ADR, the platform. For each, reply CONFIRMED, REFUTED or UNPROVEN, with the file:line that decides it, and your own severity: <paste the three severity lines>
```

## Report

In the user's language, most severe first:

1. **Result:** the SHA, how many findings per severity, and which checks did not run.
2. **Findings:** severity, file:line, the attack in two or three sentences, the fix, and `ships:` label it would carry. Mark UNPROVEN ones as such.
3. **For the owner to check:** every "unknown", with the exact console page or command that settles it.
4. **Holds:** one line per attacker question that held.
5. **Next step:** offer to fix the findings, and for a HIGH that is live in production, to open a draft GitHub security advisory, which only the owner sees. Offer an ADR for a risk the owner chooses to accept.
