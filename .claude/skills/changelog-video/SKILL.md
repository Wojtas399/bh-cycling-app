---
name: changelog-video
description: Make a short changelog video of one BH Cycling release, with phone screens that match the real app, music and share copy.
argument-hint: '<version, e.g. 0.4.0>'
disable-model-invocation: true
---

# Changelog video

Turn one release into a 20–30 s landscape video (1920×1080, 30 fps): a version roll, one scene per user-facing change on a phone that looks exactly like the app, and an end card. Chat with the owner in Polish; every word in the video and the share copy is Polish too.

The video is a browser page drawn as a pure function of time, captured frame by frame in headless Chrome, scored by a synthesized soundtrack and encoded with ffmpeg. [`LOOK.md`](LOOK.md) holds how to draw the app and the gotchas met before; read it before step 4.

Output goes to `.scratch/changelog-video-<version>/` (git ignores `.scratch/`): deliverables at the top, everything else in `work/`.

## 1. Collect the changes

The release is `rc/<version>`; the previous one is the highest older `rc/*` branch.

```sh
git fetch origin
git log --merges --first-parent --format='%s' origin/rc/<prev>..origin/rc/<version>
```

Read each PR (`gh pr view <n>`) and keep the changes a rider would notice. Chores, docs, e2e, CI and invisible fixes stay out. Group PRs that ship one feature into one change.

For each change, find in the code:

- its **name** as the app shows it (the `t('…')` strings), not the spec's name;
- its **path**: where a rider starts and every tap to reach it, including a switch that turns it on in Ustawienia;
- every **screen** it touches.

Done when every kept change has a name, a path and a screen list.

## 2. Confirm with the owner

Send the list in one message and ask, all at once:

- Is the list right, and are these the names to use?
- Screenshots of every screen on the list, from their device. Screens rebuilt from code alone come out wrong.
- Anything that has to be shown, such as a setting to switch on or a tile to tap.

Done when the owner has confirmed the list and sent the screenshots, or said to build without them.

## 3. Plan

Write `plan.md` and `work/timeline.json` together. The music is 120 BPM (beat 0.5 s, bar 2 s), so every cut, tap and pop sits on a 0.25 s step.

- **Hook (0–3 s):** the old version rolls to the new one on a beat; one line saying what the app is.
- **One scene per change (3–4 s each; 6–8 s when the path is long):** the finger walks the path from step 1, then the change does its thing. A screen never appears without the tap that opens it. One readable line per scene, held about 0.3 s per word once it is fully in.
- **Outro (4 s):** logo, `BH Cycling <version>`, the change names, "Na Intervals.icu · iOS i Android".

Sum the scenes. Past 25 s, tell the owner the length when you deliver and offer where to cut.

`timeline.json` drives the soundtrack (`example-0.3.0/timeline.json` is a full one). Times are in seconds:

| Field      | Shape                   | Sound                                           |
| ---------- | ----------------------- | ----------------------------------------------- |
| `duration` | number                  | whole video; the last 1 s fades out             |
| `hook`     | time                    | bell chime on the version roll                  |
| `drums`    | `[from, to]`            | kick, hats and bass; claps join 5 s in          |
| `outro`    | time                    | two kicks and a held bass under the end card    |
| `cuts`     | times                   | soft swell into a sub hit, one per scene change |
| `touches`  | `[time, note, gain]`    | quiet pluck, one per tap                        |
| `dyads`    | `[time, [notes], gain]` | soft confirm: a toast, a glow                   |
| `bells`    | times                   | rising bell triad: medals, badges               |
| `swells`   | times                   | filtered noise swell: a rotation, a big move    |

Notes are MIDI in A minor: 64 E, 69 A, 72 C, 74 D, 76 E, 79 G, 81 A.

## 4. Build

Copy `example-0.3.0/video.html` to `work/video.html` and rebuild its scenes for this release, matching each screen to the owner's screenshots: layout, labels, icons, order of cards. Keep the phone, tab bar, sheet, keyboard and finger. Copy `Ionicons.ttf` and `horse-mark.png` into `work/` (paths in `LOOK.md`). Data on screen is fictional.

Check stills before any full render:

```sh
S=.claude/skills/changelog-video/scripts
node $S/capture.mjs <out>/work/video.html <out>/work/stills <duration> <times…>
bash $S/sheet.sh <out>/work/sheet.png <out>/work/stills/t_*.png   # up to 9 per sheet
```

`capture.mjs` uses macOS Google Chrome; set `CHROME=<binary>` for another. Take times from the timeline: the middle of every scene, every tap, and both ends of every transition. Look at each still and fix overflow, clipped glyphs, collisions and anything that differs from the screenshots. Done when a sheet of every scene and every transition edge shows nothing to fix.

## 5. Render

```sh
node $S/capture.mjs <out>/work/video.html <out>/work/frames <duration> all
node $S/synth.mjs <out>/work/timeline.json <out>/work/music.wav
bash $S/encode.sh <out> <duration> <posterSeconds>
```

Pick the poster from the outro once everything has settled. `encode.sh` bakes it in as frame 0 and fails on a wrong frame count. Then pull frames from `video.mp4` itself at four scene times with `ffmpeg -ss <t> -i video.mp4 -frames:v 1` and check they show what the plan says.

## 6. Deliver

Write `share-copy.txt`: 2–3 Polish sentences, one clause per change, no URL.

Reply with links to `video.mp4`, `poster.jpg` and `share-copy.txt`, the length, and an offer to change any scene. On each round of fixes, add a revision note to `plan.md`, re-render, and run the step 5 checks again.
