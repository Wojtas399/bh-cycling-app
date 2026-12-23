# BH Cycling 0.3.0: changelog video plan

**What it is:** BH Cycling, a dark, phone-first cycling training app for iOS and Android built on Intervals.icu.
**Changes in 0.3.0** (merged between `rc/0.2.0` and `rc/0.3.0`), named as the app names them:

1. **Waga** (#555, #572, #608): turn it on in Ustawienia, enter a measurement (saved on Intervals.icu), tap the tile for the chart.
2. **Wellness** (#601): tap the Home tile for Gotowość, Sen, HRV and Tętno with history.
3. **Widok poziomy** (#586): one tap turns a chart sideways, full screen.
4. **Oznaczenia wyścigów** (#580): Races in gold, silver and bronze with a medal.
5. **Statusy aktywności** (#561): done workouts glow green, missed ones red.

**Hook:** "0.2.0" rolls to "0.3.0" on a beat over soft green and gold glows.
**Outro:** horse mark, "BH Cycling 0.3.0", the five names, "Na Intervals.icu · iOS i Android". No URL.

## Data shown

All numbers, dates and race names are fictional (Waga 72,4 → 72,1 kg, Sen 7h 45m, "Wielka Pętla Beskidów"). Screens follow the owner's device screenshots; the data on them does not.

## Music

120 BPM (beat 0.5 s, bar 2 s), A minor, Am–F–C–G. Events in `timeline.json`.

## Storyboard (29.5 s, 30 fps, 1920×1080)

| #                     | Time      | On screen                                                                                                                                                                                                                                                  | Readable line                                                         |
| --------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 1 Hook                | 0.0–3.0   | "0.2.0" → "0.3.0", the 3 rolls in at 1.0                                                                                                                                                                                                                   | "Nowości w aplikacji treningowej dla kolarzy"                         |
| 2 Waga                | 3.0–11.0  | Ustawienia → Funkcje: Waga switch on (4.5), tab to Główna (5.5); + (6.0), sheet prefilled 72,4 "Zastąpi 72,4 kg z 19 gru", ⌫ (6.75), 1 (7.0), Zapisz (7.5), toast "Zapisano" (7.75); tap the Waga tile (8.85), push to the chart, hold-to-read (9.7–10.65) | three lines: switch it on, enter it, see the chart                    |
| 3 Wellness            | 11.0–15.5 | Pop back to Główna, tap the Wellness tile (11.85), push (12.0); Gotowość line draws, Sen bars grow, hold on Sen                                                                                                                                            | "Stuknij kafelek, a zobaczysz gotowość, sen, HRV i tętno z historią." |
| 4 W poziomie          | 15.5–18.5 | Tap expand (15.25), phone turns, Sen across the screen, hold                                                                                                                                                                                               | "Jedno stuknięcie i wykres zajmuje cały ekran."                       |
| 5 Oznaczenia wyścigów | 18.5–22.0 | Gold, silver, bronze Race tiles; medals pop at 19.0 / 19.25 / 19.5                                                                                                                                                                                         | "Złoto, srebro i brąz. Priorytet wyścigu widać od razu."              |
| 6 Statusy aktywności  | 22.0–25.5 | Three Workout tiles; done glows green (23.0), missed red (23.5), planned stays plain                                                                                                                                                                       | "Wykonane treningi świecą na zielono, pominięte na czerwono."         |
| 7 Outro               | 25.5–29.5 | Logo, name, five changes; fade out 29.1–29.5                                                                                                                                                                                                               | change list                                                           |

Poster: frame at 28.0 s.
