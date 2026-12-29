/* Who's in the foam? How it lies on a letter, and what his finger does to it.
 * Only sums in here, no pictures and no page: wash.js plays it and bath.js draws it solid.
 *
 * All in the letter's own units (friend() in art.js): 100 wide, 130 high. The heap is the same
 * for every letter, so its outline gives nobody away, and it leaves room for the eyes. It lies
 * in two layers. The first rub takes what is on top, and something shows through: somebody red!
 * Another rub there, and he sees a piece of who it is. */

const EYE = 11.5, HIGH = 46, LOW = 121;
const RUB = 9, TAP = 21;           /* how far round his finger it goes. Wider, and a quick boy was done in a second and a half */
const NEXT = 300;                  /* ms. Once across takes one layer, and back again the next */
const LAZY = 14;                   /* rubbing where there is none left: after this far the nearest bit slides off by itself */
export const GROW = 320, FLY = 420;      /* ms: how long a bit takes to come, and to go */

const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), on = b => b.off === null;

/* letter: points all over it, [[x, y], ...]. eyes: the middle of each. It foams up from the water. */
export function heap(letter, eyes, now = 0, rnd = Math.random){
  const high = Math.min(HIGH, Math.min(...letter.map(p => p[1])) + 4), balls = [];
  const bit = (x, y, r, top, froth = 0) => balls.push({ x, y, r, top, froth, n: rnd() * 6.3, off: null, vx: 0, vy: 0, lids: [], hides: [], born: now + (LOW - y) / (LOW - high) * 240 + rnd() * 120 + (top ? 80 : 0) });
  const clear = (x, y, r, how) => !eyes.some(([ex, ey]) => Math.hypot(x - ex, y - ey) < EYE + r * how);        /* it can see out */
  const lay = (step, big, top) => {
    let odd = 0;
    for(let row = high + (top ? 6 : 0); row < LOW; row += step * .86, odd ^= 1) for(let i = -12 + odd * step / 2; i < 113; i += step){
      const x = i + (rnd() - .5) * step * .3, y = row + (rnd() - .5) * step * .3, r = big * (.94 + rnd() * .14), side = Math.max(0, Math.abs(x - 50) - 40);
      if(y > high - 2 + side * side * .054 /* a heap, not a box: its shoulders are round */ && clear(x, y, r, top ? .7 : .62)) bit(x, y, r, top);
    }
  };
  lay(10.5, 8.6, false); lay(17, 12.6, true);
  /* and froth on it: all of a size it looked like cobbles */
  for(const b of balls.filter(b => b.top)) for(let i = 0; i < 2; i++){ const a = rnd() * 6.3, r = 3.4 + rnd() * 3.6, x = b.x + Math.cos(a) * b.r * .8, y = b.y + Math.sin(a) * b.r * .8; if(y > high && clear(x, y, r, 1)) bit(x, y, r, true, 1); }
  if(eyes.length > 1) bit((eyes[0][0] + eyes[1][0]) / 2, eyes[0][1] + 12, 7.5, false);        /* under and between them, or the top of an I looks out there */
  const lids = balls.filter(b => b.top && !b.froth); for(const b of balls) if(!b.top) b.lids = lids.filter(l => apart(l, b) < l.r * .85);
  /* every bit of the letter that it hides, and how many lie on it */
  let hidden = 0;
  for(const [x, y] of letter){ const by = balls.filter(b => apart(b, { x, y }) < b.r * .95), p = { n: by.length }; if(p.n){ hidden++; for(const b of by) b.hides.push(p); } }
  return { balls, hidden, left: hidden, lazy: 0 };
}

/* how much of the letter he can see, 0 to 1 */
export const shows = h => 1 - h.left / Math.max(1, h.hidden);

function take(h, b, now, vx, vy){
  b.off = now; b.vx = vx; b.vy = vy;
  for(const p of b.hides) if(!--p.n) h.left--;
}

/* His finger is at x, y, and has come `far` to get there. A tap goes through both layers.
   Gives back how many bits he took. */
export function rub(h, x, y, now, { tap = false, far = 0, vx = 0, vy = 0 } = {}){
  const at = { x, y }, loose = b => on(b) && now >= b.born && (tap || b.top || b.lids.every(l => !on(l) && now - l.off >= NEXT));
  let n = 0;
  for(const b of h.balls.filter(b => loose(b) && apart(b, at) < (tap ? TAP + b.r * .3 : RUB + b.r * .2))){ take(h, b, now, vx, vy); n++; }
  h.lazy = n ? 0 : h.lazy + (tap ? LAZY : far);
  if(h.lazy >= LAZY){
    h.lazy = 0; let best = null; for(const b of h.balls) if(loose(b) && b.hides.some(p => p.n) && (!best || apart(b, at) < apart(best, at))) best = b;
    if(best){ take(h, best, now, vx, vy); n++; }
  }
  return n;
}

/* there he is: the rest of it flies off him, all at once */
export function burst(h, now, rnd = Math.random){
  for(const b of h.balls) if(on(b)){ const a = Math.atan2(b.y - 88, b.x - 50); take(h, b, now + rnd() * 90, Math.cos(a) * (34 + rnd() * 40), Math.sin(a) * 34 - 18 - rnd() * 26); }
}

/* where a bit of it is now, and how big: [x, y, r], or nothing. `still`: he has motion switched off */
export function at(b, now, still = false){
  if(still) return on(b) ? [b.x, b.y, b.r] : null;
  const q = on(b) ? 0 : (now - b.off) / FLY; if(q >= 1) return null;
  if(q > 0) return [b.x + b.vx * q, b.y + b.vy * q + 34 * q * q, b.r * (1 - q * q)];
  const k = (now - b.born) / GROW - 1; if(k <= -1) return null;
  return [b.x, b.y, b.r * (k >= 0 ? 1 : 1 + 2.4 * k * k * k + 1.4 * k * k)];      /* it comes a little too big, and settles */
}
/* is any of it on its way somewhere? */
export const busy = (h, now) => h.balls.some(b => on(b) ? now < b.born + GROW : now < b.off + FLY);
