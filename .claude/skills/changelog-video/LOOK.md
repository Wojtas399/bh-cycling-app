# BH Cycling on screen

How to draw the app inside the video. Read the source for anything this file does not cover: it is the truth, this file is a cache of what is slow to find.

## Identity

- Colours: `constants/theme.ts`. Page `#0A0A0A`. Sheen card `linear-gradient(160deg,#1E1E20,#0A0A0A)`, 1px hairline, radius 16 (`SheenSurface`). Text `#F2F2F7` / `#AEAEB2` / `#636366`. Accent `#0A84FF`, green `#34C759`.
- Status Glow (`lib/statusGlow.ts`): done glows green, missed red, planned stays plain.
- Race priority (`lib/racePriorityStyle.ts`): gold `#FFC53D`, silver `#C7CDD6`, bronze `#C98A4B`, border at 35 %.
- Motion: `cubic-bezier(.23,1,.32,1)`.
- Logo: `assets/images/horse-mark.png`.
- UI copy is Polish. Take every label from the `t('…')` strings in the code, never from memory.

## Icons

- In-app icons are Ionicons. Copy `node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.ttf` into `work/` and look glyph codes up in `.../glyphmaps/Ionicons.json` (e.g. `add` 61699, `medal-outline` 62534, `scan-outline` 62810, `close` 62026, `chevron-back` 61993).
- The tab bar is the exception: it uses SF Symbols (`app/(app)/(tabs)/_layout.tsx`: `house`/`house.fill`, `calendar`, `gearshape`/`gearshape.fill`), so Ionicons look wrong there. The `ICON` table and `tabbarHtml(sel)` in `example-0.3.0/video.html` already draw them: filled icon and bold white label for the selected tab, outline and `#AEAEB2` for the rest.

## The phone

`example-0.4.0/video.html` is the worked example for the format: captions and phone paced by `pace.js`, Home, the Calendar month and week, Workout Details with a map and profiles, the Fitness and Wellness charts with a held day, and a bottom sheet. `example-0.3.0/video.html` uses the old, faster format, so take only its screens: a 393×852 phone with Home, Ustawienia, a bottom sheet with the iOS number pad, a toast, detail screens with line and bar charts, hold-to-read, the landscape page, a finger that taps, and a pushed-screen transition. Lift pieces from it rather than redrawing them.

The structure: `render(t)` draws captions and glows in video time and calls `renderPhone(phoneClock(t))` for the phone; `window.__ready` waits for fonts and images; `?t=12.3` in the URL renders one moment for a quick look.

## Gotchas met before

- **Rolling digits clip.** A digit inside an `overflow:hidden` roll span with gradient text loses its right edge. Give the clip span and the gradient span padding plus a matching negative margin.
- **Class beats utility.** A component class that sets `position: relative` overrides an `.abs` utility declared earlier. Put `position:absolute` inline on such elements.
- **Reveal with a clipPath.** Drawing a chart line in by sliding a page-coloured rectangle over it shows a seam; animate the width of a `clipPath` rect.
- **Lay out lists with flex.** Absolutely placed captions in a settings list collide with the cards. Use a flex column and measure a control's position at runtime (`getBoundingClientRect`) when a finger must hit it, caching it only while that page is visible.
- **Hide with `display:none`.** `visibility:hidden` is overridden by a child's `visibility:visible`.
- **Fictional data only.** Weight, sleep, HRV, names, race names and dates are stand-ins. Never the owner's real numbers, name or email, even if their screenshots show them.
