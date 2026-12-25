/* Driving along a letter: only the sums, so that they can be tested. The roads themselves
 * are in roads.js, and plow.js is the game. */
import { ROADS } from "./roads.js";
import { EAR, APART } from "./learn.js";

/* how far from the road his finger may be, and how far ahead it can pull, in letter units (a letter is about 70 high) */
export const NEAR = 30, AHEAD = 34;
/* of two bits of road about as near, the further one: on the inside of a bend the nearest is where he already is, and there it stopped */
const LEAN = .3;

/* The road of a letter: every line with how long it is, and a way to ask where you are after so far. */
export function road(ch){
  return ROADS[ch].map(flat => {
    let p = []; for(let i = 0; i < flat.length; i += 2) p.push([flat[i], flat[i + 1]]);
    if(p.length < 2) p = [[p[0][0] - 3, p[0][1]], [p[0][0] + 3, p[0][1]]];            /* the dot on an i */
    const at = [0]; for(let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const long = at[at.length - 1];
    const where = s => { s = Math.max(0, Math.min(long, s)); let i = 1; while(i < p.length - 1 && at[i] < s) i++; const t = (s - at[i - 1]) / (at[i] - at[i - 1] || 1); return [0, 1].map(j => p[i - 1][j] + (p[i][j] - p[i - 1][j]) * t); };
    const way = s => { const a = where(s - 5), b = where(s + 5); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    return { long, where, way };
  });
}
/* How far along his finger pulls it from `s`: to the nearest bit of road just ahead, if he is anywhere near. Never back. */
export function pull(line, s, x, y){
  let best = NEAR, to = s;
  for(let q = s, end = Math.min(line.long, s + AHEAD); ; q = Math.min(end, q + 2)){ const [a, b] = line.where(q), off = Math.hypot(a - x, b - y), d = off - (q - s) * LEAN; if(off <= NEAR && d <= best){ best = d; to = q; } if(q >= end) break; }
  return to;
}
/* how much he is shown: 2 all of it, 1 the next bit, 0 nothing until he waits */
export const guide = box => box < EAR ? 2 : box < APART ? 1 : 0;
