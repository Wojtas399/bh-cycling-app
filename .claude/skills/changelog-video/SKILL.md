---
name: changelog-video
description: Make a short changelog video of one BH Cycling release, with phone screens that match the real app, music and share copy.
argument-hint: '<version, e.g. 0.4.0>'
disable-model-invocation: true
---

# Changelog video

Turn one release into a landscape video (1920×1080, 30 fps), about 60–70 s for four changes: a version roll, one scene per user-facing change on a phone that looks exactly like the app, and an end card. Chat with the owner in Polish; every word in the video and the share copy is Polish too.

**The viewer must never need to pause.** They read a caption first, then watch the phone: the two never compete for attention. Length follows from that, never the other way round.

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

Write `plan.md`, `work/pace.js` and `work/sounds.json` together.

The phone is animated on its own clock, and `pace.js` decides when that clock runs. Start from `example-0.4.0/pace.js` and rewrite the calls in `pace()`:

- `read(scene, caption)` stops the phone and dims it while the caption is new. The time comes from the word count (0.55 s + 0.22 s per word, at least 1.75 s; the owner found 0.35 s per word too slow). Pass `{ bright: true }` when the caption describes what the frozen phone shows.
- `play(to, rate)` runs the phone clock up to `to`. Taps and page changes run at rate 1, drags across a chart at about 0.5, long scrolls at about 0.85.
- `hold(seconds)` freezes the phone at full brightness, so the viewer can take in a result.

Rules for the script:

- **Hook (about 4 s):** the old version rolls to the new one; one line saying what the app is.
- **One scene per change,** made of beats: `read` → `play` → `hold`. One caption covers one thing to see, in at most 10 words. When the phone goes on to show something else, write a new caption.
- The finger walks the path from step 1. A screen never appears without the tap that opens it.
- Every new screen gets a `hold` of 0.25–0.4 s before the finger acts on it, and every result stays about 1.2 s, counting any part of the phone clock where nothing moves.
- Freeze only where nothing moves and the finger is hidden, unless the caption is about a held finger.
- **Outro (about 5 s):** logo, `BH Cycling <version>`, the change names, "Na Intervals.icu · iOS i Android".

Never speed up reading or holds to make the video shorter. Drop a caption or a change instead, and tell the owner the length when you deliver.

`sounds.json` lists the sounds on the phone clock. Keep taps on its 0.25 s steps: the music is 120 BPM, and `pace.js` pads every pause so they stay on the beat. This turns it into the soundtrack timeline and prints every caption with its reading time:

```sh
node .claude/skills/changelog-video/scripts/timeline.mjs <out>/work/pace.js <out>/work/sounds.json <out>/work/timeline.json
```

`timeline.json` drives the soundtrack. `sounds.json` has the same fields, except that `duration`, `drums` and `cuts` are worked out from `pace.js`. Times are in seconds:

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

Copy `example-0.4.0/video.html` to `work/video.html`, next to `pace.js`, and rebuild its scenes for this release, matching each screen to the owner's screenshots: layout, labels, icons, order of cards. Keep the phone, tab bar, sheet, keyboard and finger. Copy `Ionicons.ttf` and `horse-mark.png` into `work/` (paths in `LOOK.md`). Data on screen is fictional.

Check stills before any full render:

```sh
S=.claude/skills/changelog-video/scripts
node $S/capture.mjs <out>/work/video.html <out>/work/stills <duration> <times…>
bash $S/sheet.sh <out>/work/sheet.png <out>/work/stills/t_*.png   # up to 9 per sheet
```

`capture.mjs` uses macOS Google Chrome; set `CHROME=<binary>` for another. Times are video time. Take them from the timeline: the middle of every caption's reading time, every tap, every hold, and both ends of every transition. Look at each still and fix overflow, clipped glyphs, collisions and anything that differs from the screenshots. During every reading time, check that the phone is still and dimmed (or `bright` on purpose). Done when a sheet of every scene and every transition edge shows nothing to fix.

## 5. Render

```sh
bash $S/render.sh <out>/work/video.html <out>/work/frames <duration>
node $S/synth.mjs <out>/work/timeline.json <out>/work/music.wav
bash $S/encode.sh <out> <duration> <posterSeconds>
```

`render.sh` splits the frames across six Chromes; pass a fourth argument to change that. Run it in the background and wait for it.

Pick the poster from the outro once everything has settled. `encode.sh` bakes it in as frame 0 and fails on a wrong frame count. Then pull frames from `video.mp4` itself at four scene times with `ffmpeg -ss <t> -i video.mp4 -frames:v 1` and check they show what the plan says.

## 6. Deliver

Write `share-copy.txt`: 2–3 Polish sentences, one clause per change, no URL.

Reply with links to `video.mp4`, `poster.jpg` and `share-copy.txt`, the length, and an offer to change any scene. On each round of fixes, add a revision note to `plan.md`, re-render, and run the step 5 checks again.
