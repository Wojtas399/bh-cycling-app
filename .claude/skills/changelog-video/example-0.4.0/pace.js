// Pacing: read first, then watch. The phone scenes are drawn on their own clock; this script
// says when that clock runs, slows down or stands still while a caption is being read.
// play(to, rate) runs the phone clock, hold(s) freezes it, read(scene, caption) freezes it
// until the caption has been read. No DOM here: the page and timeline.mjs both use this file.
const HEADS = {
  1: 'Nowa Główna.',
  2: 'Podświetlenie dnia.',
  3: 'Zgodność z planem.',
  4: 'Jak odzyskać dane.',
};
const SECONDS_PER_WORD = 0.22,
  SETTLE = 0.55,
  SHORTEST_READ = 1.75;

function pace() {
  const segments = [],
    captions = [];
  let now = 0,
    clock = 0,
    lastScene = null;
  const add = (seconds, to = clock) => {
    if (seconds <= 0) return;
    segments.push({ from: now, to: now + seconds, a: clock, b: to });
    now += seconds;
    clock = to;
  };
  // Phone events sit on a 0.25 s grid of their own clock; keep them on the beat.
  const onBeat = seconds => {
    const offset = now + seconds - clock;
    return seconds + Math.ceil(offset * 4 - 1e-6) / 4 - offset;
  };
  const play = (to, rate = 1) => add((to - clock) / rate, to);
  const hold = seconds => add(onBeat(seconds));
  const read = (scene, text, { bright = false } = {}) => {
    if (scene !== lastScene) add(Math.ceil(now * 2 - 1e-6) / 2 - now);
    const words = (
      text + (scene === lastScene ? '' : ' ' + HEADS[scene])
    ).split(/\s+/).length;
    const start = now;
    add(onBeat(Math.max(SHORTEST_READ, SETTLE + words * SECONDS_PER_WORD)));
    captions.push({ scene, text, bright, start, end: now, words });
    lastScene = scene;
  };

  play(2.5);
  hold(1);
  play(3);

  read(1, 'Fitness na górze, a pod nim plan na dziś i jutro.');
  play(4.39);
  hold(1.2);
  read(1, 'Niżej nowa sekcja Zdrowie: Wellness i Waga.');
  play(4.6);
  play(5.6, 0.85);
  play(5.75);
  hold(1.2);
  play(6.97);

  read(2, 'Stuknij Fitness i przytrzymaj palec na wykresie.');
  play(7.78);
  hold(0.4);
  play(8.4);
  play(8.87, 0.5);
  read(2, 'Wybrany dzień świeci, a reszta wykresu przygasa.', { bright: true });
  play(9.42, 0.5);
  hold(0.25);
  play(10.34);
  read(2, 'W Wellness działa to tak samo.');
  play(11.06);
  hold(0.25);
  play(11.8);
  hold(0.4);
  play(12.1);
  play(12.68, 0.5);
  hold(0.25);
  play(13.45);
  hold(0.25);
  play(13.6);
  play(14.27, 0.5);
  hold(0.4);
  play(15.58);

  read(3, 'Procent pokazuje, jak blisko planu był trening.');
  play(15.99);
  hold(1.2);
  read(3, 'Jest też w szczegółach i w widoku tygodnia.');
  play(17.3);
  hold(1.4);
  play(18.58);
  hold(0.4);
  play(20.55);
  hold(0.9);

  read(4, 'Brak danych ze Stravy? Stuknij aktywność.');
  play(22);
  hold(1);
  read(4, 'Otwórz ją na Stravie albo odzyskaj dane.');
  play(23);
  hold(0.9);
  play(23.6);
  hold(0.4);
  play(25);

  play(26.4);
  hold(0.25);
  play(28.55);
  play(29);
  segments[segments.length - 1].to = now = Math.ceil(now * 2) / 2;

  return { segments, captions, duration: now };
}
const PACE = pace();
function phoneClock(t) {
  const s = PACE.segments.find(x => t < x.to) ?? PACE.segments.at(-1);
  return s.a + (s.b - s.a) * Math.min(1, (t - s.from) / (s.to - s.from));
}
function videoTime(clock) {
  const s = PACE.segments.find(x => x.b > x.a && clock >= x.a && clock <= x.b);
  return s.from + ((clock - s.a) / (s.b - s.a)) * (s.to - s.from);
}
