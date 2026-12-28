/* Now and then a letter does something funny.
 *
 * Only after he has found it and she has finished telling him who it is, and before she asks
 * for the next: something that moves while he should be listening takes the listening away. It
 * is the letter itself that moves, so what he is laughing at is the shape he is learning.
 *
 * It is a surprise: not every time, never promised, and he can't tell which one will do it.
 * Not when he had to be shown which letter it was, or tapping everything would pay as well.
 *
 * A letter never turns or leans, not even for a joke: b, d, p and q are one shape turned about.
 * So it only goes up, down and sideways, and gets bigger and smaller. */
import * as S from "./sfx.js";

const T = (x, y, w, h = w) => `translate(${x}%,${y}%) scale(${w},${h})`;
/* how it moves [when, what], how long it takes, and what is heard [when, what] */
export const SILLY = {
  /* three bounces, each higher than the last */
  boing: { ms: 1150, at: [[0, T(0, 0, 1)], [.07, T(0, 0, 1.12, .82)], [.18, T(0, -16, .96, 1.06)], [.28, T(0, 0, 1.14, .8)], [.42, T(0, -32, .94, 1.1)], [.55, T(0, 0, 1.2, .72)], [.75, T(0, -54, .92, 1.14)], [.92, T(0, 0, 1.16, .8)], [1, T(0, 0, 1)]], hear: [[.07, "boing", 0], [.28, "boing", 1], [.55, "boing", 2]] },
  /* flat as a pancake, and up again */
  pancake: { ms: 1050, at: [[0, T(0, 0, 1)], [.12, T(0, -14, .94, 1.1)], [.24, T(0, 0, 1.34, .30)], [.58, T(0, 0, 1.30, .34)], [.72, T(0, -22, .82, 1.26)], [.88, T(0, 0, 1.1, .9)], [1, T(0, 0, 1)]], hear: [[.22, "plop", 0], [.6, "boing", 2]] },
  /* gone! There it is */
  peep: { ms: 1100, at: [[0, T(0, 0, 1)], [.1, T(0, 0, 1.1, .86)], [.24, T(0, 0, .06, .06)], [.58, T(0, 0, .06, .06)], [.72, T(0, -12, 1.16, 1.2)], [.86, T(0, 0, 1.08, .9)], [1, T(0, 0, 1)]], hear: [[.14, "drop"], [.6, "pop", .8]] },
  /* a tickle all over, and a hop */
  shiver: { ms: 950, at: [[0, T(0, 0, 1)], ...[1, 2, 3, 4, 5, 6, 7].map(i => [.02 + i * .075, T(i % 2 ? 6 : -6, 0, i % 2 ? 1.04 : .98, i % 2 ? .97 : 1.02)]), [.62, T(0, 0, 1.12, .84)], [.8, T(0, -20, .95, 1.08)], [.92, T(0, 0, 1.08, .92)], [1, T(0, 0, 1)]], hear: [[.02, "shake"], [.3, "shake"], [.62, "boing", 1]] },
  /* it blows itself up like a balloon and lets go */
  balloon: { ms: 1150, at: [[0, T(0, 0, 1)], [.16, T(0, 0, 1.1, 1.08)], [.22, T(0, 0, 1.07, 1.05)], [.36, T(0, 0, 1.2, 1.18)], [.42, T(0, 0, 1.17, 1.14)], [.54, T(0, 0, 1.3, 1.26)], [.62, T(0, 0, 1.3, 1.26)], [.78, T(0, 0, .82, .84)], [.9, T(0, 0, 1.06, 1.04)], [1, T(0, 0, 1)]], hear: [[.02, "puff", 0], [.24, "puff", 1], [.44, "puff", 2], [.62, "fizz"]] }
};
const NAMES = Object.keys(SILLY);

/* Whose turn is it? One in three to five, and never the same joke twice running. */
let next = 2, last = "";
export function funny(how = "", rnd = Math.random){
  if(how === "helped" || --next > 0) return "";
  next = 3 + Math.floor(rnd() * 3);
  const others = NAMES.filter(n => n !== last);
  return last = others[Math.floor(rnd() * others.length)];
}

/* Resolves when it stands still again. Straight away if there is no joke, or things are to keep still.
   Two may do it together (peek.js): then one of them is mute, or it is all heard twice over. */
export async function play(el, name, reduced, mute = false){
  const s = SILLY[name]; if(!s || reduced || !el || !el.isConnected || !el.animate) return;
  const timers = mute ? [] : s.hear.map(([t, what, ...more]) => setTimeout(() => { if(el.isConnected) S[what](...more); }, t * s.ms));
  await el.animate(s.at.map(([offset, transform]) => ({ offset, transform, easing: "ease-in-out" })), { duration: s.ms }).finished.catch(() => {});
  if(!el.isConnected) timers.forEach(clearTimeout);
}
