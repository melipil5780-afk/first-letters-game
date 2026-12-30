/* Who's in the foam? How it lies on a letter, and what his finger does to it.
 * Only sums in here, no pictures and no page: wash.js plays it and bath.js draws it solid.
 *
 * All in the letter's own units (friend() in art.js): 100 wide, 130 high. The heap is the same
 * for every letter, so its outline gives nobody away, and it leaves room for the eyes. It lies
 * in two layers. The first rub takes what is on top, and under it the foam has taken on some of
 * its colour: somebody red! Another rub there, and he sees a piece of who it is.
 *
 * What he scrapes off doesn't just go (30 December 2026: it did, and he couldn't see that it was he
 * who did it). It piles up in front of the sponge, drops off it in dollops, falls into the water
 * and melts there. And foam that hangs on nothing comes down by itself. */

const EYE = 11.5, HIGH = 46, LOW = 121;
const WIDE = 12, DEEP = 8.5, TAP = 19;             /* how far round his finger it goes: as far as the sponge does. Wider, and a quick boy was done in a second and a half */
const NEXT = 300;                  /* ms. Once across takes one layer, and back again the next */
const LAZY = 14;                   /* rubbing where there is none left: after this far the nearest bit slides off by itself */
const CARRY = 13, FALL = 330;      /* how many dollops the sponge pushes along, and how fast they drop: letter units, and seconds */
export const GROW = 320, FLY = 420;      /* ms: how long a bit takes to come, and a fleck of froth to go */

const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), on = b => b.off === null;

/* letter: points all over it, [[x, y], ...]. eyes: the middle of each. It foams up from the water. */
export function heap(letter, eyes, now = 0, rnd = Math.random){
  const high = Math.min(HIGH, Math.min(...letter.map(p => p[1])) + 4), balls = [];
  const bit = (x, y, r, top, of = null) => { const b = { x, y, r, top, of, froth: +!!of, flecks: [], by: [], n: rnd() * 6.3, off: null, slip: 0, lids: [], hides: [], born: now + (LOW - y) / (LOW - high) * 240 + rnd() * 120 + (top ? 80 : 0) }; balls.push(b); if(of) of.flecks.push(b); };
  const clear = (x, y, r, how) => !eyes.some(([ex, ey]) => Math.hypot(x - ex, y - ey) < EYE + r * how);        /* it can see out */
  const lay = (step, big, top) => {
    const from = high + (top ? 6 : 0), to = LOW - (top ? 8 : 2), rows = Math.round((to - from) / step / .86); let odd = 0;      /* the lowest row always stands in the water, or its feet look out */
    for(let i = 0, row = from; i <= rows; row = from + (to - from) * ++i / rows, odd ^= 1) for(let over = -12 + odd * step / 2; over < 113; over += step){
      const x = over + (rnd() - .5) * step * .3, y = row + (rnd() - .5) * step * .3, r = big * (top ? .94 + rnd() * .14 : .9 + rnd() * .3), side = Math.max(0, Math.abs(x - 50) - 40);
      if(y > high - 2 + side * side * .054 /* a heap, not a box: its shoulders are round */ && clear(x, y, r, top ? .7 : .62)) bit(x, y, r, top);
    }
  };
  lay(8.8, 7.3, false); lay(17, 12.6, true);
  if(eyes.length > 1) bit((eyes[0][0] + eyes[1][0]) / 2, eyes[0][1] + 12, 7.5, false);        /* under and between them, or the top of an I looks out there */
  /* and froth on it: all of a size it looked like cobbles, and the last of it like ping-pong balls */
  for(const b of balls.slice()) for(let i = 0; i < 2; i++){ const a = rnd() * 6.3, r = b.top ? 3.4 + rnd() * 3.6 : 2.2 + rnd() * 2.4, x = b.x + Math.cos(a) * b.r * .8, y = b.y + Math.sin(a) * b.r * .8; if(y > high && clear(x, y, r, 1)) bit(x, y, r, b.top, b); }
  const whole = balls.filter(b => !b.of), lids = whole.filter(b => b.top);
  for(const b of whole){ if(!b.top) b.lids = lids.filter(l => apart(l, b) < l.r * .85); b.by = whole.filter(o => o !== b && apart(o, b) < (o.r + b.r) * .8); }
  for(const b of balls) if(b.of) b.lids = b.of.lids;
  /* every bit of the letter that it hides, and how many lie on it */
  let hidden = 0;
  for(const [x, y] of letter){ const by = balls.filter(b => apart(b, { x, y }) < b.r * .95), p = { n: by.length }; if(p.n){ hidden++; for(const b of by) b.hides.push(p); } }
  return { balls, whole, hidden, left: hidden, lazy: 0, t: now, moved: false };
}

/* how much of the letter he can see, 0 to 1 */
export const shows = h => 1 - h.left / Math.max(1, h.hidden);
/* how much of its colour this bit has taken on, 0 to 1: none until what lay on top of it is gone, so nothing is given away */
export function blush(b, now){
  if(b.top || !b.lids.length || !b.hides.length && !(b.of && b.of.hides.length)) return 0; let last = 0;
  for(const l of b.lids){ if(on(l)) return 0; last = Math.max(last, l.off); }
  return Math.max(0, Math.min(1, (now - last) / 260)) * Math.min(1, (b.of || b).hides.length / 4);
}

/* Off it comes. hand: whose sponge it sticks to, { x, y, sx, sy }, where that is and which way it is going */
function take(h, b, now, vx, vy, hand = null){
  if(!on(b)) return 0; b.off = now; b.vx = vx; b.vy = vy; h.moved = true; b.at = [b.x, b.y, b.r]; b.from = b.y; b.land = 123 + (b.n * 7.3) % 1 * 9;
  if(hand && !b.of){ const p = hand.pile || (hand.pile = []); p.push(b); b.held = hand; b.until = now + 260 + b.n * 85; if(p.length > CARRY) drop(p[0]); }
  for(const p of b.hides) if(!--p.n) h.left--;
  let n = 1; for(const f of b.flecks) n += take(h, f, now, vx * .8 + Math.cos(f.n) * 34, vy * .8 - 20 + Math.sin(f.n) * 30);
  return n;
}
function drop(b){ const f = b.held; b.held = null; f.pile.splice(f.pile.indexOf(b), 1); b.vx = (f.sx || 0) * (12 + b.n * 4) + Math.cos(b.n) * 10; b.vy = -8 - b.n * 3; b.from = b.at[1]; b.carried = true; }

/* His finger is at x, y, and has come `far` to get there. A tap goes through both layers, and it splashes.
   Gives back how many bits he took. */
export function rub(h, x, y, now, { tap = false, far = 0, hand = null } = {}){
  const at = { x, y }, loose = b => on(b) && now >= b.born && (tap || b.top || b.lids.every(l => !on(l) && now - l.off >= NEXT));
  const near = b => tap ? apart(b, at) < TAP + b.r * .3 : Math.hypot((b.x - x) / (WIDE + b.r * .25), (b.y - y) / (DEEP + b.r * .25)) < 1;
  let n = 0;
  for(const b of h.balls) if(loose(b) && near(b)) n += tap ? take(h, b, now, (b.x - x) * 4, -50 - b.n * 9 + (b.y - y) * 2) : take(h, b, now, 0, 0, hand);
  h.lazy = n ? 0 : h.lazy + (tap ? LAZY : far);
  if(h.lazy >= LAZY){
    h.lazy = 0; let best = null; for(const b of h.whole) if(loose(b) && b.hides.some(p => p.n) && (!best || apart(b, at) < apart(best, at))) best = b;
    if(best) n += take(h, best, now, 0, 0);
  }
  return n;
}

/* there he is: the rest of it flies off him, all at once */
export function burst(h, now, rnd = Math.random){
  for(const b of h.whole) if(on(b)){ const a = Math.atan2(b.y - 88, b.x - 50); take(h, b, now + rnd() * 90, Math.cos(a) * (90 + rnd() * 90), Math.sin(a) * 70 - 60 - rnd() * 60); }
}

/* What hangs on nothing. A bit needs two others to hold on to, or the water; and a few of them
   together that have lost the rest of the heap come down as well, and so does a heap beside the letter. */
const firm = b => b.y > LOW - 12 || b.by.filter(on).length > 1, bare = b => b.lids.every(l => !on(l));
function settle(h, now){
  h.moved = false; const seen = new Set(), slide = b => { if(!b.slip && bare(b)) b.slip = now + 90 + b.n * 34; };
  for(const b of h.whole) if(on(b) && !seen.has(b)){
    const all = [b]; seen.add(b); for(const a of all) for(const o of a.by) if(on(o) && !seen.has(o)){ seen.add(o); all.push(o); }
    if(!all.some(a => a.y > LOW - 12) && (all.length < 7 || all.filter(a => a.hides.length).length < all.length * .4)) for(const a of all){ a.lost = true; slide(a); }
    else for(const a of all) if(!firm(a)) slide(a);
  }
}

/* A little time goes by. Gives back how many dollops fell into the water just now */
export function move(h, now){
  const dt = Math.max(0, Math.min(.05, (now - h.t) / 1000)); h.t = now; let fell = 0;
  if(h.moved) settle(h, now);
  for(const b of h.balls){
    if(on(b)){ if(b.slip && now >= b.slip){ b.slip = 0; if(b.lost || !firm(b)) take(h, b, now, 0, 0); } continue; }
    if(b.gone || now < b.off) continue;
    const p = b.at, f = b.held;
    if(f){          /* in front of the sponge, and when he turns round it swings over to the other side */
      const a = b.n / 6.3, c = (b.n * 5.7) % 1 * 2 - 1, k = 1 - Math.exp(-dt * 22), sx = f.sx || 0, sy = f.sy || 0;
      p[0] += (f.x + sx * (11 + a * 5) - sy * c * 11 - p[0]) * k; p[1] += (f.y + sy * (8 + a * 4) + sx * c * 7 - 1 - p[1]) * k; p[2] += (b.r * .72 - p[2]) * k;
      if(f.up || now > b.until) drop(b); continue;
    }
    if(b.wet){ const q = (now - b.wet) / (700 + b.n * 140); p[0] += (p[0] < 50 ? -7 : 7) * dt; p[2] = b.big * (1 - q * q); if(q >= 1) b.gone = true; continue; }
    b.vy += FALL * dt; p[0] += b.vx * dt; p[1] += b.vy * dt; b.vx *= 1 - dt * 1.6;
    if(b.of){ const q = (now - b.off) / FLY; p[2] = b.r * (1 - q * q); if(q >= 1) b.gone = true; }
    else { p[2] += (b.r * .72 - p[2]) * Math.min(1, dt * 9); if(p[1] >= b.land && b.vy > 0){ p[1] = b.land; b.wet = now; b.big = p[2]; fell++; } }
  }
  return fell;
}

/* where a bit of it is now, and how big: [x, y, r], or nothing. `still`: he has motion switched off */
export function at(b, now, still = false){
  if(!on(b)) return still || b.gone ? null : b.at;
  if(still) return [b.x, b.y, b.r];
  const k = (now - b.born) / GROW - 1; if(k <= -1) return null;
  return [b.x, b.y, b.r * (k >= 0 ? 1 : 1 + 2.4 * k * k * k + 1.4 * k * k)];      /* it comes a little too big, and settles */
}
/* is any of it on its way somewhere? */
export const busy = (h, now) => h.moved || h.balls.some(b => on(b) ? b.slip || now < b.born + GROW : !b.gone);
