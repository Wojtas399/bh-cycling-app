// Synthesizes the soundtrack: 120 BPM, A minor (Am–F–C–G), 48 kHz 16-bit stereo WAV.
// Every event sits on the video's timeline, so cuts and taps land on the beat grid.
//
// Usage: node synth.mjs <timeline.json> <out.wav>
// timeline.json (times in seconds; keep them on 0.25 s steps):
// {
//   "duration": 29.5,                 // whole video; the last 1 s fades out
//   "hook": 1.0,                      // bell chime on the version roll
//   "drums": [3, 25.5],               // kick, hats and bass run from..to; claps join 5 s in
//   "outro": 25.5,                    // two kicks and a held bass for the end card
//   "cuts": [3, 11, 15.5],            // a soft swell into a sub hit on each scene cut
//   "touches": [[4.5, 79, 0.9]],      // UI taps: [time, MIDI note in A minor, gain]
//   "dyads": [[7.75, [76, 81], 1]],   // soft confirm (a toast, a glow): [time, notes, gain]
//   "bells": [19.0, 19.25, 19.5],     // rising bell triad (medals, badges), one note per time
//   "swells": [15.4]                  // filtered noise swell (a rotation, a big move)
// }
// A-minor notes for touches: 64 E, 69 A, 72 C, 74 D, 76 E, 79 G, 81 A.
import { readFileSync, writeFileSync } from 'node:fs';

const [cfgPath, outPath] = process.argv.slice(2);
if (!cfgPath || !outPath) { console.error('usage: node synth.mjs <timeline.json> <out.wav>'); process.exit(1); }
const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
const { duration: DUR, hook = null, drums = null, outro = null, cuts = [], touches = [], dyads = [], bells = [], swells = [] } = cfg;

const SR = 48000, N = Math.round(SR * DUR), BEAT = 0.5;
const L = new Float32Array(N), R = new Float32Array(N);
const sendL = new Float32Array(N), sendR = new Float32Array(N);
const mtof = m => 440 * 2 ** ((m - 69) / 12);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;

function add(t0, len, fn, gain = 1, pan = 0, send = 0) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(len * SR);
  const gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < n; i++) {
    const k = s0 + i; if (k < 0 || k >= N) continue;
    const v = fn(i / SR);
    L[k] += v * gl; R[k] += v * gr; sendL[k] += v * gl * send; sendR[k] += v * gr * send;
  }
}
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));

// one chord per bar (2 s), Am F C G on repeat; the last bar resolves to Am
const Am = [57, 60, 64], F = [53, 57, 60], C = [48, 55, 64], G = [55, 59, 62];
const BARS = Math.ceil(DUR / 2);
const CH = Array.from({ length: BARS }, (_, b) => (b === BARS - 1 ? Am : [Am, F, C, G][b % 4]));
const ROOT = CH.map(c => (c === Am ? 45 : c === F ? 41 : c === C ? 36 : 43));
const barAt = t => Math.min(BARS - 1, Math.floor(t / 2));

// pad: detuned saws through a one-pole lowpass
for (let b = 0; b < BARS; b++) {
  for (const m of CH[b]) for (const det of [-0.08, 0.08]) {
    const f = mtof(m + det); let lp = 0, ph = Math.random();
    const a = 1 - Math.exp(-2 * Math.PI * (b < 1 ? 900 : 1500) / SR);
    add(b * 2, 2.25, t => {
      ph += f / SR; const saw = 2 * (ph % 1) - 1; lp += a * (saw - lp);
      return lp * Math.min(1, t / 0.25) * Math.min(1, (2.25 - t) / 0.3);
    }, 0.022, det > 0 ? 0.35 : -0.35, 0.5);
  }
}

// pluck arpeggio, 8ths, chord tones up an octave
const ARP = [0, 1, 2, 1, 2, 0, 1, 2];
for (let k = 0; k * BEAT / 2 < DUR - 1; k++) {
  const t0 = k * BEAT / 2; const f = mtof(CH[barAt(t0)][ARP[k % 8]] + 12);
  add(t0, 0.5, t => (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * env(t, 0.003, 0.11),
    0.045, k % 2 ? 0.3 : -0.3, 0.45);
}

// drums and bass
const kick = (t0, g = 1) => add(t0, 0.4, t => Math.sin(2 * Math.PI * (45 + 95 * Math.exp(-t * 28)) * t) * env(t, 0.002, 0.13), 0.42 * g);
function hat(t0) {
  let hp = 0, prev = 0;
  add(t0, 0.08, t => { const n = rnd(); hp = 0.85 * (hp + n - prev); prev = n; return hp * env(t, 0.001, 0.018); }, 0.05, 0.2, 0.1);
}
function clap(t0) {
  let bp = 0;
  add(t0, 0.3, t => { const n = rnd(); bp += 0.35 * (n - bp); return (n - bp) * env(t, 0.002, 0.07); }, 0.08, -0.1, 0.4);
}
if (drums) {
  const [from, to] = drums;
  for (let t0 = from; t0 < to; t0 += BEAT) {
    const s = Math.round(t0 / BEAT);
    kick(t0, s % 2 ? 0.85 : 1);
    hat(t0 + BEAT / 2);
    if (t0 >= from + 5 && s % 2 === 1) clap(t0);
    for (const h of [0, 1]) {
      const tb = t0 + h * BEAT / 2; const f = mtof(ROOT[barAt(tb)]);
      add(tb, 0.24, t => (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t)) * env(t, 0.004, 0.12), h ? 0.13 : 0.16);
    }
  }
}
if (outro !== null) {
  kick(outro, 1.1); kick(outro + 1, 0.7);
  add(outro, 3.0, t => Math.sin(2 * Math.PI * mtof(41) * t) * Math.min(1, t / 0.02) * Math.exp(-t / 1.2), 0.16);
  add(outro + 2, 2.0, t => Math.sin(2 * Math.PI * mtof(45) * t) * Math.min(1, t / 0.02) * Math.exp(-t / 1.0), 0.14);
}

// scene cuts: soft noise swell into a sub hit
for (const c of cuts) {
  let lp = 0;
  add(c - 0.5, 0.5, t => { const n = rnd(); lp += (0.02 + 0.25 * (t / 0.5)) * (n - lp); return lp * (t / 0.5) ** 2; }, 0.12, 0, 0.6);
  add(c, 1.0, t => Math.sin(2 * Math.PI * 55 * t) * env(t, 0.005, 0.35), 0.22);
}

// hook chime on the version roll: A5 + E6 + A6 bell
if (hook !== null) for (const [m, g] of [[81, 1], [88, 0.6], [93, 0.25]]) {
  const f = mtof(m);
  add(hook, 1.8, t => Math.sin(2 * Math.PI * f * t) * env(t, 0.004, 0.45), 0.05 * g, 0, 0.8);
}

// UI touches: quiet in-key plucks
for (const [t0, m, g = 1] of touches) {
  const f = mtof(m);
  add(t0, 0.6, t => (Math.sin(2 * Math.PI * f * t) + 0.2 * Math.sin(6 * Math.PI * f * t)) * env(t, 0.002, 0.08), 0.045 * g, 0.15, 0.6);
}
for (const [t0, ms, g = 1] of dyads) for (const m of ms) {
  const f = mtof(m);
  add(t0, 1.4, t => Math.sin(2 * Math.PI * f * t) * Math.min(1, t / 0.1) * Math.exp(-t / 0.5), 0.035 * g, 0, 0.9);
}
const BELL = [81, 84, 88];
bells.forEach((t0, i) => {
  for (const [k, g] of [[0, 1], [12, 0.3]]) {
    const f = mtof(BELL[i % 3] + k);
    add(t0, 1.2, t => Math.sin(2 * Math.PI * f * t) * env(t, 0.003, 0.35), 0.032 * g, 0.2, 0.8);
  }
});
for (const t0 of swells) {
  let lp = 0;
  add(t0, 0.85, t => { const n = rnd(); lp += (0.01 + 0.08 * Math.sin(Math.PI * t / 0.85)) * (n - lp); return lp * Math.sin(Math.PI * t / 0.85); }, 0.10, -0.2, 0.7);
}

// send: two feedback delays (dotted 8th, 8th) + a short comb "room"
const D1 = Math.floor(SR * 0.375), D2 = Math.floor(SR * 0.25);
const outL = new Float32Array(N), outR = new Float32Array(N);
for (let i = 0; i < N; i++) {
  outL[i] = sendL[i] + (i >= D1 ? outR[i - D1] * 0.32 : 0);
  outR[i] = sendR[i] + (i >= D2 ? outL[i - D2] * 0.32 : 0);
}
const combs = [1557, 1617, 1491, 1422].map(n => ({ buf: new Float32Array(n), i: 0, lp: 0 }));
for (let i = 0; i < N; i++) {
  const x = (sendL[i] + sendR[i]) * 0.5; let y = 0;
  for (const c of combs) { const o = c.buf[c.i]; c.lp = o * 0.6 + c.lp * 0.4; c.buf[c.i] = x + c.lp * 0.78; c.i = (c.i + 1) % c.buf.length; y += o; }
  L[i] += outL[i] * 0.25 + y * 0.05; R[i] += outR[i] * 0.25 + y * 0.05;
}

// master: fade the last second, soft clip, peak normalize to -1 dBFS
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR; const fade = Math.min(1, Math.max(0, DUR - t)) * Math.min(1, t / 0.01);
  L[i] = Math.tanh(L[i] * 1.2) * fade; R[i] = Math.tanh(R[i] * 1.2) * fade;
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const g = 0.89 / peak;
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g)) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g)) * 32767), 46 + i * 4);
}
writeFileSync(outPath, buf);
console.log('wrote', outPath, 'peak', peak.toFixed(3));
