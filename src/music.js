/* A little tune for the way in: the opening page and the meadow, and nowhere else.
 *
 * Never in a game. There he is listening for one letter, and talk in the background makes
 * it harder for children his age to learn words (docs/teaching-model.md); nobody has
 * properly tested music, so the games stay quiet. It fades as he picks a game, drops right
 * down while she is speaking, and stops by itself when nobody has touched anything for a
 * while. Made in code like the other noises: written for this game, no recording, no file.
 */
import { running } from "./sfx.js";
import { talking } from "./voice.js";

/* ---------- the tune: beats from the start of the bar, and how long ---------- */
const RATE = 22050, BPM = 104, BEAT = 60 / BPM, SWING = .58;
const N = n => { const [, l, s, o] = /^([A-G])(#?)(\d)$/.exec(n); return 440 * 2 ** (({ C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 })[l] / 12 + (s ? 1 / 12 : 0) + (+o - 4)); };
const CHORD = { C: ["C3", "G3", "E4", "G4"], F: ["F3", "C3", "F4", "A4"], G: ["G3", "D3", "F4", "B4"], Am: ["A3", "E3", "E4", "C5"], Dm: ["D3", "A3", "F4", "A4"] };
const A1 = [["C", "0E5 1G5 1.5E5 2C5 3E5"], ["F", "0F5 1A5 2F5 3.5G5"], ["C", "0G5 .5E5 1C5 2E5 3G5"], ["G", "0D5 1B4 1.5D5 2G4"]];
const A2 = [["C", "0E5 1G5 1.5E5 2C5 3E5"], ["F", "0F5 1A5 2C6 3A5"], ["G", "0G5 .5F5 1D5 2B4 3D5"], ["C", "0C5 1E5 2C5"]];
const B1 = [["Am", "0C6 1A5 2E5 3A5"], ["F", "0A5 .5G5 1F5 2C5"], ["Dm", "0D5 .5F5 1A5 2F5 3D5"], ["G", "0G5 1D5 1.5F5 2D5 3B4"]];
export const BARS = [...A1, ...A2, ...B1, ...A2];
export const LENGTH = BARS.length * 4 * BEAT;

/* struck and left to ring: wooden keys for the tune, a soft pluck for what goes under it */
const VOICE = {
  key:   { ring: .62, up: .004, parts: [[1, 1, 1], [3.93, .20, .22], [9.2, .05, .08]] },
  pluck: { ring: .20, up: .005, parts: [[1, 1, 1], [2, .34, .7], [3, .12, .5]] },
  low:   { ring: .42, up: .008, parts: [[1, 1, 1], [2, .55, .8], [3, .26, .6], [4, .10, .5]] }
};
export function notes(){
  const out = [], at = (bar, beat) => { const b = Math.floor(beat), f = beat - b; return (bar * 4 + b + (f === .5 ? SWING : f)) * BEAT; };
  BARS.forEach(([c, tune], i) => {
    for(const t of tune.split(" ")){ const m = /^([\d.]+)([A-G].*)$/.exec(t), beat = +m[1]; out.push({ t: at(i, beat), f: N(m[2]), v: beat % 2 ? .24 : .29, how: "key" }); }
    const [a, b, x, y] = CHORD[c];
    out.push({ t: at(i, 0), f: N(a), v: .20, how: "low" }, { t: at(i, 2), f: N(b), v: .16, how: "low" });
    for(const beat of [1, 3]) for(const [n, d] of [[x, 0], [y, .012]]) out.push({ t: at(i, beat) + d, f: N(n), v: .075, how: "pluck" });
  });
  return out;
}
/* One time round, worked out once. What is still ringing at the end is laid over the
   beginning, so that it goes round without a seam. */
export async function render(rest = async () => {}){
  const n = Math.round(LENGTH * RATE), d = new Float32Array(n), all = notes();
  for(const [k, { t, f, v, how }] of all.entries()){
    const { ring, up, parts } = VOICE[how], from = Math.round(t * RATE), r = ring * Math.min(1.25, (440 / f) ** .35), long = Math.round(r * 5.5 * RATE);
    for(const [mult, amp, last] of parts){
      const w = 2 * Math.PI * f * mult / RATE; if(f * mult > RATE * .42) continue;
      const c = 2 * Math.cos(w), fall = Math.exp(-1 / (r * last * RATE)); let s1 = -Math.sin(w), s2 = -Math.sin(2 * w), e = v * amp;
      for(let i = 0; i < long; i++){ const s = c * s1 - s2; s2 = s1; s1 = s; const u = i / (up * RATE); d[(from + i) % n] += s * e * (u < 1 ? u : 1); e *= fall; if(e < 1e-5) break; }
    }
    if(k % 12 === 11) await rest();
  }
  return d;
}

/* ---------- when it plays ---------- */
/* Her voice is levelled to about .22; this sits well under it, and nearly away when she talks */
export const LOUD = .30, UNDER = .16, ALONE = 120000;
let on = true, wanted = false, made = null, now = null, spot = 0, touched = 0, watch = 0;
export function enable(v){ on = !!v; sync(); }
export function want(v){ wanted = !!v; sync(); }

function fade(){
  if(!now) return; const { c, src, g, t0 } = now; now = null; clearInterval(watch);
  try { spot = (spot + c.currentTime - t0) % LENGTH; const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .12); src.stop(t + .7); } catch {}
}
const due = () => on && wanted && !document.hidden && touched && performance.now() - touched < ALONE;
function sync(){
  if(!due()) return fade();
  const c = running(); if(!c || (now && now.c === c)) return;
  if(!made){ made = render(() => new Promise(r => setTimeout(r, 0))); }
  made.then(d => {
    if(!due() || c !== running() || (now && now.c === c)) return;
    fade();
    const buf = c.createBuffer(1, d.length, RATE); buf.copyToChannel(d, 0);
    const src = c.createBufferSource(), g = c.createGain(); src.buffer = buf; src.loop = true; src.connect(g); g.connect(c.destination);
    g.gain.value = 0; g.gain.setTargetAtTime(talking() ? LOUD * UNDER : LOUD, c.currentTime, .5); src.start(0, spot); now = { c, src, g, t0: c.currentTime, low: talking() };
    clearInterval(watch); watch = setInterval(() => {
      if(!due()) return fade();
      const low = talking(); if(!now || low === now.low) return;
      now.low = low; now.g.gain.setTargetAtTime(low ? LOUD * UNDER : LOUD, now.c.currentTime, low ? .05 : .45);
    }, 50);
  });
}
/* A phone allows sound only after a finished tap, and takes a moment to wake up */
let waking = 0;
const tap = () => { touched = performance.now(); clearInterval(waking); sync();
  /* Safari can take most of a second over it: keep looking till it plays, not three times and never again */
  waking = setInterval(() => { sync(); if(now || !due() || performance.now() - touched > 8000) clearInterval(waking); }, 150); };
for(const e of ["touchend", "click", "keydown"]) document.addEventListener(e, tap, { capture: true, passive: true });
document.addEventListener("visibilitychange", sync);
/* what it is doing, for the tests */
export const state = () => ({ on, wanted, playing: !!now, low: !!now && now.low, gain: now ? now.g.gain.value : 0 });
