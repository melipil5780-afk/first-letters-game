/* Who's hiding? Who stands behind the doors, and how many of them there are.
 * Only rules in here, no pictures and no page: peek.js plays it.
 *
 * There are two of everybody. How many doors goes by how easily he finds them, and it is the
 * only thing that does: a letter never goes up or down here (see peek.js). */
import * as L from "./learn.js";

export const LEAST = 2, MOST = 4;                    /* pairs on a wall: four doors, six, eight */
export const size = n => Math.max(LEAST, Math.min(MOST, n | 0));

/* A round is two walls. The first is one he can do, and the second is his size. */
export const walls = level => { const n = size(level); return [Math.max(LEAST, n - 1), n]; };

/* B and b are called the same, so they are the same letter here too. */
export const same = (a, b) => L.big(a) === L.big(b);

/* After a wall of `n`: how many for next time. `turns` is how many times he opened two doors.
 * Opening them blind takes about nine for three pairs. Fewer than two for each pair, with
 * nobody helping, and he is remembering where they are: one more. Three for each pair and it
 * is too much to keep in mind: one fewer. The easy wall at the start decides nothing. */
export function next(level, n, turns, helped = 0){
  const now = size(level);
  if(n < now) return now;
  if(turns >= n * 3) return size(now - 1);
  return !helped && turns < n * 2 ? size(now + 1) : now;
}

/* Who hides this time: up to `n` pairs, [[a, b], ...], and a and b are nearly always the same thing twice.
 *
 *   - Somebody he is still learning, always, and no more than half of them if he has others.
 *   - Never two that look alike while one of them is new to him: to match them he would have
 *     to know already what he is here to learn.
 *   - Not the ones from the last wall, if there are others, so every letter gets a turn.
 *   - Once he has both, a big one and its little one may be a pair: they are called the same.
 *   - Of one letter only ever one pair. Two pairs of B would mean two that are called the same
 *     and don't belong together. */
export function hiders(s, n, last = [], rnd = Math.random){
  const has = c => s.set.includes(c), fresh = c => has(c) && L.isNew(s.hist, c);
  const names = [...new Set(s.set.map(L.big))], isNew = c => fresh(c) || fresh(c.toLowerCase()), news = names.filter(isNew).length;
  const most = news === names.length ? n : Math.max(1, Math.floor(n / 2));
  const forms = c => [c, c.toLowerCase()].filter(has);
  const alike = (a, b) => forms(a).some(x => forms(b).some(y => L.alike(x, y)));
  const twins = (a, b) => (a === "I" && b === "L" || a === "L" && b === "I") && has("l");      /* a big I and a little l are one and the same to look at */

  const out = [];
  while(out.length < n && out.length < names.length){
    const nu = out.filter(isNew).length, cost = c =>
      (isNew(c) ? nu < most ? 0 : 60 : nu || !news ? 0 : 40)                                  /* a new one first, and then not too many */
      + out.reduce((t, x) => t + (twins(c, x) ? 1000 : 0) + (isNew(c) || isNew(x) ? alike(c, x) * 200 + L.rhymes(c, x) * 8 : 0), 0)
      + last.includes(c) * 20 + rnd() * 10;
    const left = names.filter(c => !out.includes(c)).map(c => [cost(c), c]).sort((a, b) => a[0] - b[0]);
    if(out.length && left[0][0] >= 1000) break;
    out.push(left[0][1]);
  }

  let mixed = Math.floor(n / 2);
  return out.map(c => {
    const l = c.toLowerCase(), both = has(c) && has(l);
    if(both && !fresh(c) && !fresh(l) && mixed-- > 0) return [c, l];
    const one = !both ? forms(c)[0] : fresh(c) ? c : fresh(l) ? l : rnd() < .5 ? c : l;
    return [one, one];
  });
}
