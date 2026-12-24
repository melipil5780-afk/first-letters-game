/* The hill the train goes into: a stone gateway big enough for the letters, turned a
 * little towards him so that he can see right into it, a grassy hill over the top, and
 * the inside, where there are lamps. The country outside is changed while he is in there.
 *
 * Sizes are in wagons: one unit is as long as a wagon.
 */
import { M, chain, shape, rgb, mix, dice, clamp } from "./stage.js";

const LEAN = .87, SIN = Math.sin(LEAN), COS = Math.cos(LEAN);     /* how far the gateway is turned our way */
const R = .50, UP = 1.10, WALL = 1.04, HIGH = 2.02, PEAK = 3.0, LONG = 1.7;     /* its opening; the wall it is in; the hill; how far in we can see */
const A = WALL * COS;                                              /* how deep the wall goes, back to front */
const STONE = rgb("#d6cbb7"), PALE = rgb("#ece3d2"), EARTH = "#80573a";
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, rise = t => 1 - (1 - clamp(t, 0, 1)) ** 2.2;

/* the outline of the opening: up one side, over, and down the other */
const OPEN = (() => { const o = [[-R, 0]]; for(let i = 0; i <= 14; i++){ const a = Math.PI - i / 14 * Math.PI; o.push([Math.cos(a) * R, -UP - Math.sin(a) * R]); } o.push([R, 0]); return o; })();
/* every face seen from both sides, lit from its own */
const flat = tris => { const o = []; for(const [a, b, c] of tris){ const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; for(const p of [a, b, c]) o.push(...p, n[0] / l, n[1] / l, n[2] / l); } return o; };
const quad = (o, a, b, c, d) => o.push([a, b, c], [a, c, d]);

const MAKE = {
  soft: () => shape.box(1, 1, 1, .16, 1, false), lump: () => shape.ball(8, p => { const n = 1 + .13 * (Math.sin(p[0] * 7 + 2) * Math.sin(p[1] * 8 + 1) + Math.sin(p[2] * 9 + p[0] * 4)); return p.map(v => v * n); }),
  gem: () => shape.raw([0, 1, 2, 3, 4, 5].flatMap(i => { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, p = [Math.cos(a) * .6, 0, Math.sin(a) * .6], q = [Math.cos(b) * .6, 0, Math.sin(b) * .6]; return [[[0, -1, 0], q, p], [[0, .5, 0], p, q]]; })),
  lamp: () => shape.ball(9, p => [p[0] * .8, p[1] * 1.1, p[2] * .8]), cap: () => shape.spin([[0, -.5], [.3, -.42], [.95, 0], [.9, .06], [0, .04]], 14, .6),
  face: () => { const o = [], box = OPEN.map(([x, y]) => { const c = -UP * .8, k = Math.min(WALL / Math.max(1e-4, Math.abs(x)), y > c + .3 ? 9 : (HIGH + c) / Math.max(1e-4, c - y)); return y > -.01 ? [Math.sign(x) * WALL, 0] : [clamp(x * k, -WALL, WALL), clamp(c + (y - c) * Math.min(k, 9), -HIGH, 0)]; });
    const pts = OPEN.map((p, i) => [p, box[i]]); const out = [];
    for(let i = 0; i < pts.length - 1; i++){ const [a, A_] = pts[i], [b, B_] = pts[i + 1]; quad(out, [...a, 0], [...b, 0], [...B_, 0], [...A_, 0]); if(A_[0] !== B_[0] && A_[1] !== B_[1]) out.push([[...A_, 0], [...B_, 0], [Math.abs(A_[0]) >= WALL ? A_[0] : B_[0], -HIGH, 0]]); quad(out, [...a, 0], [...b, 0], [...b, .2], [...a, .2]); }
    quad(out, [-WALL, 0, 0], [-WALL, -HIGH, 0], [-WALL, -HIGH, .22], [-WALL, 0, .22]); quad(out, [WALL, 0, 0], [WALL, -HIGH, 0], [WALL, -HIGH, .22], [WALL, 0, .22]); quad(out, [-WALL, -HIGH, 0], [WALL, -HIGH, 0], [WALL, -HIGH, .22], [-WALL, -HIGH, .22]);
    return flat(out); },
  /* the inside, running straight on along the track */
  mouth: () => bore(0, .62), dark: () => { const o = bore(.62, LONG); return o; }, end: () => { const o = []; for(let i = 0; i < OPEN.length - 1; i++) o.push([[LONG, -UP * .7, 0], [LONG - OPEN[i][0] * SIN, OPEN[i][1], OPEN[i][0] * COS], [LONG - OPEN[i + 1][0] * SIN, OPEN[i + 1][1], OPEN[i + 1][0] * COS]]); return flat(o); }
};
function bore(a, b){ const out = [], P = ([t, y], x) => [x - t * SIN, y, t * COS]; for(let i = 0; i < OPEN.length - 1; i++) quad(out, P(OPEN[i], a), P(OPEN[i + 1], a), P(OPEN[i + 1], b), P(OPEN[i], b)); return flat(out); }

/* ---------- the hill ----------
 * z is how far behind the middle of the track. Half as long as it is deep there. */
const NEAR = -(A + 2.1), FAR = A + 3;
/* round at the front, so that it runs out into the grass and does not stop at a line */
const nose = z => Math.sqrt(Math.max(0, 1 - ((-A - z) / (-A - NEAR)) ** 2.4));
const half = (l, z) => z > A ? l + SIN / COS * A - .45 * (z - A) : z < -A ? (l - SIN / COS * A + .50 * (z + A)) * nose(z) : l + SIN / COS * z;
const brow = z => z > A ? HIGH * (1 - ease((z - A) / 1.7)) : z < -A ? HIGH * (1 - ease((-A - z) / 1.5)) : HIGH;
export function height(l, x, z){
  const b = brow(z), e = half(l, z) - Math.abs(x); if(e < 0) return 0;
  const n = .10 * Math.sin(x * 2.1 + 1) * Math.sin(z * 1.7) + .06 * Math.sin(x * 4.7 + z * 3);
  return Math.max(0, (b + (PEAK + n * 2 - b) * rise(e / 1.9)) * ease((z - NEAR) / 2.0) * rise((FAR - z) / 1.9));
}
function mound(l){
  const NX = 30, NZ = 26, out = [], zs = [], add = (a, b, c, d) => quad(out, a, b, c, d);
  for(let j = 0; j <= NZ; j++) zs.push(NEAR + (FAR - NEAR) * j / NZ); for(const e of [-A, A]){ let n = 0; zs.forEach((z, j) => { if(Math.abs(z - e) < Math.abs(zs[n] - e)) n = j; }); zs[n] = e; }
  const P = (i, j) => { const z = zs[j], h = half(l, z), t = i / NX * 2 - 1, x = Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.35) * h; return [x, -height(l, x * .9999, z), z]; };
  for(let j = 0; j < NZ; j++) for(let i = 0; i < NX; i++) add(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1));
  /* the grass runs down to the ground either side of the wall */
  for(let j = 0; j < NZ; j++) if(zs[j] >= A - .01 || zs[j + 1] <= -A + .01) for(const i of [0, NX]){ const a = P(i, j), b = P(i, j + 1), s = i ? 1 : -1, foot = p => [p[0] + s * -p[1] * .55, .02, p[2]]; add(a, b, foot(b), foot(a)); }
  return shape.raw(out.filter(([a, b, c]) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) > 1e-7; }).map(([a, b, c]) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return u[2] * w[0] - u[0] * w[2] > 0 ? [a, c, b] : [a, b, c]; }));
}

export function diggings(){
  let st, made = "", plants = [];
  const put = (n, at, col, o) => st.put(st.mesh("dig-" + n, MAKE[n]), at, col, o);

  /* x: the middle of the hill. l: half its length at the track. q: a wagon */
  function hill(s, x, G, zc, q, l, P, rail){
    st = s; const key = l.toFixed(2);
    if(made !== key){
      made = key; st.remesh("dig-hill", () => mound(l)); const r = dice(8); plants = [];
      for(let i = 0; i < 90; i++){ const z = NEAR + .5 + r() * (A + 2.3), px = (r() * 2 - 1) * half(l, z) * .93, y = height(l, px, z); if(y > .25) plants.push({ x: px, y, z, a: r(), k: i % 9 }); }
    }
    const grass = P.snow ? rgb("#eef4fa") : P.sea ? rgb("#8cc46a") : rgb(P.ground[0]);
    st.put(st.mesh("dig-hill"), M.at(x, G, zc, q), grass, { kind: P.snow ? 8 : 10, gloss: .02, a: 2.2, b: 2.2 });
    for(const e of [-1, 1]){                                   /* the way in, and the way out */
      const g = M.at(x + e * l * q, G, zc, -e * q, q, q), t = chain(g, M.at(0, 0, 0), M.ry(Math.PI / 2 + LEAN - Math.PI), M.at());
      const o = { gloss: 0, cast: false };
      put("mouth", g, [.36, .27, .21], o); put("dark", g, [.13, .09, .07], o); put("end", g, [.05, .035, .03], o);
      const w = chain(g, turn);
      put("face", w, STONE, { kind: 7, b: 3.6, gloss: .04 });
      for(let i = 0; i <= 12; i++){ const a = Math.PI * i / 12, c = R + .10; put("soft", chain(w, M.at(-Math.cos(a) * c, -UP - Math.sin(a) * c, -.03), M.rz(a - Math.PI / 2), M.at(0, 0, 0, .155, i === 6 ? .30 : .22, .20)), i % 2 ? STONE : PALE, { gloss: .05 }); }
      for(const d of [-1, 1]) for(let i = 0; i < 5; i++) put("soft", chain(w, M.at(d * (R + .10), -.11 - i * .22, -.03, i % 2 ? .20 : .25, .21, .20)), i % 2 ? PALE : STONE, { gloss: .05 });
      put("soft", chain(w, M.at(0, -HIGH - .05, .06, WALL * 2 + .14, .16, .40)), PALE, { gloss: .05 });
    }
    plants.forEach((p, i) => {
      const at = [x + p.x * q, G - p.y * q, zc + p.z * q], s = q * (.7 + p.a * .6);
      if(p.k === 0) for(const [bx, by, bk] of [[-.5, 0, .5], [.1, -.16, .62], [.62, .02, .44]]) st.put(rail("lump"), M.at(at[0] + bx * s * .42, at[1] + by * s * .42 - s * .05, at[2], bk * s * .42), P.snow ? [.97, .98, 1] : rgb(P.sea ? ["#4f9f45", "#6fbb52"][i % 2] : P.tree[i % 2]), { kind: 5, gloss: .05 });
      else if(P.snow) return;
      else if(p.k < 6){ st.put(rail("daisy"), chain(M.at(at[0], at[1] - s * .05, at[2] - 2), M.rx(.95), M.ry(p.a * 6), M.at(0, 0, 0, s * .11)), rgb(P.bloom[i % 3]), { gloss: .05, cast: false }); st.put(rail("dot"), M.at(at[0], at[1] - s * .06, at[2] - 4, s * .034), rgb("#ffcf33"), { cast: false }); }
      else st.put(rail("tuft"), chain(M.at(at[0], at[1] + s * .02, at[2]), M.ry(p.a * 6), M.at(0, 0, 0, s * .22)), rgb(P.sea ? "#5d9f45" : P.ground[1]), { gloss: 0, cast: false });
    });
  }

  /* Inside: the earth cut open like a picture in a book, the train running through it by
     lamplight, stones and shiny things in the earth above and below. */
  function cave(s, G, zc, q, roll){
    st = s; const W = st.W * st.k(zc) * 1.25, X = st.cx, wrap = (x, p) => { x %= p; return (x < 0 ? x + p : x) - p / 2; }, top = 2.45 * q, zb = zc + .62 * q, zf = zc - .52 * q, dirt = rgb(EARTH);
    st.room = 1; st.stars = 0; st.sky = [[.12, .08, .06], [.2, .13, .09], [.2, .13, .09]]; st.orb = [0, 0, 0, 0]; st.fog = [0, 0, 0, 0];
    st.sun = [-.30, -.55, -.78]; st.sunC = [.86, .66, .42]; st.skyC = [.56, .46, .42]; st.gndC = [.40, .30, .24];
    put("soft", M.at(X, G - top / 2, zb + .2 * q, W * 1.6, top * 1.3, .4 * q), rgb("#a48a70"), { kind: 7, a: 0, b: W * 1.6 / q * .9, gloss: .03, cast: false });
    put("soft", M.at(X, G + .3 * q, zc, W * 1.6, .6 * q, 3 * q), rgb("#8b6f57"), { gloss: 0, cast: false });
    for(const [y, h] of [[-top - 4 * q, 8 * q], [.16 * q + 4 * q, 8 * q]]) put("soft", M.at(X, G + y, zf + .9 * q, W * 2.2, h, 1.8 * q), dirt, { kind: 8, gloss: 0, cast: false });
    const gap = 2.3 * q, n = Math.ceil(W / gap) + 2, wide = n * gap;
    for(let i = 0; i < n; i++){                                /* a stone rib, then a lamp */
      const x = X + wrap(i * gap - roll, wide), lx = x + gap / 2, y = Math.max(G - 1.98 * q, st.wy(0, zc) + .36 * q), on = st.calm ? 1 : 1 + .05 * Math.sin(st.t * 9 + i * 2);
      put("soft", M.at(x, G - top / 2, zb - .06 * q, .30 * q, top, .26 * q), PALE, { gloss: .05, cast: false }); put("soft", M.at(x, G - top + .12 * q, zc + .1 * q, .32 * q, .28 * q, 1.2 * q), PALE, { gloss: .05, cast: false });
      put("cap", M.at(lx, y - .16 * q, zb - .2 * q, .17 * q), [.22, .17, .15], { gloss: .5, cast: false }); put("lamp", M.at(lx, y, zb - .2 * q, .15 * q), [1, .80, .36], { glow: .95, cast: false });
      st.puff(lx, y, zb - .25 * q, .95 * q * on, [1, .74, .34], .62, 3);
    }
    const r = dice(31), many = 46, span = W * 1.3;
    for(let i = 0; i < many; i++){                             /* what is in the earth */
      const up = i % 5 < 2, x = X + wrap(r() * span - roll * 1.0, span), y = up ? G - top - (.25 + r() * 2.6) * q : G + (.42 + r() * 2.4) * q, k = (.10 + r() * .16) * q, a = r() * 6, c = ["#ff7d9c", "#67c8ff", "#ffd84d", "#8ee07c", "#c39bff"][i % 5];
      if(i % 4 === 0){ put("gem", chain(M.at(x, y, zf), M.rz(a), M.ry(a * 3), M.at(0, 0, 0, k * 1.15)), rgb(c), { gloss: 1, glow: .32, cast: false }); if(!st.calm) st.puff(x, y, zf - k * 1.3, k * (1.4 + .5 * Math.sin(st.t * 2 + i)), mix(rgb(c), [1, 1, 1], .5), .35, 3); }
      else put("lump", chain(M.at(x, y, zf), M.rz(a), M.at(0, 0, 0, k * 1.2, k * .85, k * .8)), mix(dirt, i % 3 ? [.86, .78, .66] : [.3, .2, .14], .45), { gloss: .05, cast: false });
    }
  }
  return { hill, cave };
}
/* the wall is drawn facing us and then turned to stand across the track */
const turn = [-SIN, 0, COS, 0, 0, 1, 0, 0, COS, 0, SIN, 0];
