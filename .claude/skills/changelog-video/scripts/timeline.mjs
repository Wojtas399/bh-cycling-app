import { readFileSync, writeFileSync } from 'node:fs';

const [pace, sounds, out] = process.argv.slice(2);
if (!pace || !sounds || !out) {
  console.error(
    'usage: node timeline.mjs <pace.js> <sounds.json> <timeline.json>',
  );
  process.exit(1);
}
const { PACE, videoTime } = new Function(
  readFileSync(pace, 'utf8') + ';return { PACE, videoTime }',
)();
const s = JSON.parse(readFileSync(sounds, 'utf8'));
const at = clock => Math.round(videoTime(clock) * 1000) / 1000;
const scenes = PACE.captions
  .filter((c, i, all) => c.scene !== all[i - 1]?.scene)
  .map(c => c.start);
writeFileSync(
  out,
  JSON.stringify(
    {
      duration: PACE.duration,
      hook: at(s.hook),
      drums: [scenes[0], at(s.outro)],
      outro: at(s.outro),
      cuts: [...scenes, at(s.outro)],
      touches: s.touches.map(([t, ...r]) => [at(t), ...r]),
      dyads: s.dyads.map(([t, ...r]) => [at(t), ...r]),
      bells: s.bells.map(at),
      swells: s.swells.map(at),
    },
    null,
    2,
  ) + '\n',
);
for (const c of PACE.captions)
  console.log(
    c.start.toFixed(2),
    '→',
    c.end.toFixed(2),
    `${c.words} words`,
    c.text,
  );
console.log('duration', PACE.duration);
