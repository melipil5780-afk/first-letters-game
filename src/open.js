/* The opening: the game's name in big toy letters that drop out of the sky, A, B, C and D
 * hopping in to meet him, the train going by behind them, the sheep, and one big round
 * button. The same meadow as the menu, seen from lower down, with the same trees, train
 * and sheep in it (kit, in land.js), so going in is walking on, not changing the page.
 *
 * What is on the page says where things stand: every letter of the title is drawn exactly
 * where the browser put it (#start h1), and the button where #go is. So any screen will
 * do, and without 3D the same page is there, flat.
 */
import { M, chain, shape, rgb, mix, dice, clamp } from "./stage.js";
import { kit, PARTY, HUES } from "./land.js";
import { friend } from "./art.js";

const H2 = Math.PI / 2, RED = rgb("#e8503f"), DEEP = rgb("#b93527"), WHITE = [.98, .97, .94];
const PAINT = ["#f2542d", "#f5a400", "#2f9e44", "#1c86d1", "#8b4fd6", "#e8418d"].map(rgb), WHO = [["A", 28], ["B", 205], ["C", 145], ["D", 268]];
/* a button for a small hand: a white dish, a red cushion standing out of it, and a play sign.
   All of them face him: the line is spun round, then tipped towards the front */
const soft = (R, r) => { const p = [0, 1, 2].map(i => { const a = i * 2.0944; return [Math.cos(a) * R, Math.sin(a) * R]; }), out = [];
  for(let i = 0; i < 3; i++) for(let j = 0; j <= 8; j++){ const a = i * 2.0944 - 1.0472 + j / 8 * 2.0944; out.push([p[i][0] + Math.cos(a) * r, p[i][1] + Math.sin(a) * r]); } return out; };
const MADE = {
  dish: () => shape.spin([[0, 0], [.94, 0], [.99, -.03], [1, -.08], [.98, -.14], [.93, -.17], [.88, -.15], [.86, -.10], [0, -.10]], 56, .4),
  cushion: () => shape.spin([[0, 0], [.84, 0], [.85, -.10], [.835, -.20], [.78, -.28], [.69, -.33], [.55, -.365], [.35, -.385], [0, -.395]], 56, .1),
  cloud: () => shape.ball(16, p => p.map(v => v * (1 + .035 * Math.sin(p[0] * 4 + 1) * Math.cos(p[1] * 3 + p[2] * 4)))),
  play: () => shape.slab(soft(.30, .13), .16, .07)
};

export function opening(host, set){
  let st, F = 1, G = 0, HZ = 0, wide = false, made = "", type = [], stuff = [], born = 0, off = 0, face = [];
  const { m, rail, wave, GROW, loco, truck, sheep, stands } = kit(() => st), mine = n => st.mesh("open-" + n, MADE[n]);
  const div = document.createElement("div"), gang = WHO.map(([c, h], i) => { div.innerHTML = friend(c, h); return { c, i, svg: div.firstElementChild, up: 0, x: 0, y: 0, w: 0 }; });
  const pet = { up: 0 }, go = host.querySelector("#go"), disc = host.querySelector("#go i"), press = { q: 0, v: 0 };
  const now = () => performance.now() / 1000, since = () => st.calm ? 99 : now() - born;
  /* the ground behind something at height y on the screen */
  const zAt = y => st.F * ((G - st.cy) / (y - st.cy) - 1);
  /* dropping in: 0 up in the sky, 1 there, and a bounce after it lands. h is how high it bounces */
  const drop = (t, T = .42) => t <= 0 ? [1, 0] : t < T ? [1 - (t / T) ** 2, 0] : t < T * 1.8 ? [4 * .10 * (t - T) / (T * .8) * (1 - (t - T) / (T * .8)), Math.max(0, 1 - (t - T) * 12)] : t < T * 2.3 ? [4 * .025 * (t - T * 1.8) / (T * .5) * (1 - (t - T * 1.8) / (T * .5)), 0] : [0, 0];
  const pop = t => t <= 0 ? 0 : 1 - Math.exp(-t * 7) * Math.cos(t * 13);

  function lay(){
    /* every letter of the title, where the browser set it */
    type = []; const cv = document.createElement("canvas").getContext("2d"); let n = 0;
    for(const line of host.querySelectorAll("h1 span")){
      const fs = parseFloat(getComputedStyle(line).fontSize), node = line.firstChild, r = document.createRange(); cv.font = `800 ${fs}px "Baloo 2"`; const q = cv.measureText("L");
      for(let i = 0; i < node.length; i++){ r.setStart(node, i); r.setEnd(node, i + 1); const b = st.rect(r), base = b.y + b.h / 2 + (q.fontBoundingBoxAscent - q.fontBoundingBoxDescent) / 2; type.push({ ch: node.data[i], u: fs / 100, x: b.cx, y: base, n: n++ }); }
    }
    /* what grows: big trees at the sides, small ones over the hill, flowers in front, and the middle left open */
    const r = dice(17), { W, H } = st, u = Math.min(W, H * (wide ? .9 : .5)); stuff = [];
    for(const [x, y, k] of wide ? [[.03, .60, .70], [.97, .61, .76], [.17, .54, .34], [.84, .54, .32]] : [[.02, .585, .62], [.99, .60, .70], [.20, .535, .27], [.80, .53, .26]]){ const z = zAt(H * y); stuff.push({ what: "tree", x: st.wx(W * x, z), z, s: u * k * st.k(z), r: r(), n: r(), c: stuff.length }); }
    for(let i = 0; i < 9; i++){ const z = zAt(HZ + H * (.018 + r() * .016)); stuff.push({ what: "tree", x: st.wx(W * (i + r() * .7) / 8.6, z), z, s: u * (.10 + r() * .05) * st.k(z), r: r(), n: r(), c: i }); }
    for(const [x, y, k] of [[.10, .635, .30], [.91, .65, .34], [.02, .80, .30], [1.0, .83, .32]]){ const z = zAt(H * y); stuff.push({ what: "bush", x: st.wx(W * x, z), z, s: u * k * st.k(z), r: r(), n: r(), c: stuff.length }); }
    const pen = grazes();
    const near = (x, y) => gang.some(g => Math.abs(x - g.x) < g.w * .62 && y > g.y - g.w * .55) || Math.abs(x - pen[0]) < pen[2] * .85 && y > pen[1] - pen[2] * .5 && y < pen[1] + pen[2] * .35;
    for(let b = 0; b < 7; b++){ const bx = W * (.04 + r() * .92), by = H * (.77 + r() * .22), c = b % 3; for(let i = 0; i < 6; i++){ const x = bx + (r() + r() - 1) * u * .15, y = by + (r() + r() - 1) * u * .06, z = zAt(y); if(y < H * .75 || near(x, y)) continue; stuff.push({ what: "bloom", x: st.wx(x, z), z, s: u * (.8 + r() * .4) * st.k(z), r: r(), n: r(), c }); } }
    for(let i = 0; i < 70; i++){ const x = W * r(), y = H * (.62 + r() * .40), z = zAt(y); if(Math.abs(y - H * RAILS()) < H * .035 || near(x, y)) continue; stuff.push({ what: "tuft", x: st.wx(x, z), z, s: u * (.6 + r() * .5) * st.k(z), r: r(), n: r(), c: i }); }
  }
  const RAILS = () => wide ? .715 : .690;
  /* where the sheep ends up, and how long it is, on the screen */
  const grazes = () => [st.W * (wide ? .355 : .80), st.H * (wide ? .860 : .815), wide ? Math.min(st.W * .115, st.H * .27) : st.W * .20];

  return {
    /* where each of them stands, on the screen */
    at: () => gang.map(g => ({ c: g.c, x: g.x, y: g.y - g.w * .5, w: g.w })),
    /* he touched here: whoever is standing there jumps. Gives back their letter, if it was one */
    poke(x, y){
      if(!st) return null; const r = host.getBoundingClientRect(); x -= r.left; y -= r.top;
      for(const g of gang) if(Math.abs(x - g.x) < g.w * .55 && y > g.y - g.w * 1.45 && y < g.y + g.w * .2){ g.hop = now(); return g.c; }
      if(pet.w && Math.abs(x - pet.x) < pet.w * .6 && y > pet.y - pet.w && y < pet.y + pet.w * .2){ pet.hop = now(); return "sheep"; }
      return null;
    },
    /* he pressed it: everybody jumps, and how long before the meadow opens */
    go(){ if(!st || st.calm || !host.classList.contains("real")) return 0; off = now(); press.v += 9; return 760; },
    size(s){ st = s; made = ""; },
    frame(s, dt){
      st = s; const { W, H } = st; if(!born) born = now(); wide = W > H;
      const T = since(), left = off ? now() - off : -1;
      st.F = F = Math.hypot(W, H) * 1.5; HZ = H * (wide ? .47 : .475); st.cy = H * (wide ? .40 : .43); G = H * 1.06; st.cx = W * .5 + (st.calm ? 0 : Math.sin(st.t * .25) * W * .03);
      const far = zAt(HZ), key = [W, H, host.querySelector("h1").offsetWidth].join();
      /* who stands where, on the screen */
      const w = wide ? Math.min(W * .145, H * .28) : Math.min(W * .225, H * .125); gang.forEach((g, i) => { g.x = W * (wide ? [.09, .225, .775, .91] : [.135, .375, .625, .865])[i]; g.y = H * (wide ? [.945, .90, .90, .945] : [.940, .962, .962, .940])[i]; g.w = w; });
      if(made !== key){ const c = st.cx; st.cx = W * .5; lay(); st.cx = c; made = key; }

      st.sky = ["#3fa9e8", "#a9dff8", "#eef8f0"].map(rgb); st.room = 1; st.sun = [-.45, -.78, -.52]; st.sunC = [1.14, 1.02, .82]; st.skyC = [.50, .58, .64]; st.gndC = [.36, .38, .26];
      st.fog = [...rgb("#dff2f2"), 1]; st.fogAt = [.10 / F, far * .30]; const unit = Math.min(W, H) * .4; st.unit = unit * .8; st.soft = 1.3; st.orb = [W * (wide ? .93 : .87), H * (wide ? .15 : .055), Math.min(W, H) * .075, 0]; st.orbC = rgb("#ffe27a");
      const mid = zAt(H * .74); st.look = { c: [st.cx, G - H * .1, mid * .8], w: W * st.k(mid) * .60, h: H * .55 + mid * .4, d: F * 5 }; st.ground = { a: rgb("#80c763"), b: rgb("#5fae4e"), track: [-1e6, 1, 0, 0], roll: 0, sea: 0 };
      st.put(rail("ground"), M.at(st.cx, G, -F * .3, F * 9, 1, far + F * .3), [1, 1, 1], { kind: 1, gloss: .02, cast: false });
      for(let i = 0; i < 7; i++){ const z = far * (1.02 + (i % 3) * .10), k = st.k(z), base = st.wy(HZ + 5, z), ww = W * k * (.24 + (i * 7 % 4) * .03); st.put(m("ball"), M.at(W / 2 + (i / 6 - .5) * W * k * 1.15, base, z + ww * .3, ww, H * k * (.050 + (i * 5 % 3) * .018), ww * .3), mix(rgb("#8fcb74"), rgb("#74b968"), (i % 3) / 2), { gloss: .02, cast: false }); }
      for(const [x, y, q, v] of wide ? [[.10, .16, .30, 6], [.60, .07, .22, 4], [.80, .33, .26, 5]] : [[.08, .06, .30, 5], [.70, .30, .34, 6], [.30, .405, .26, 4]]){ const z = far * .8, k = Math.min(W, H * 1.2) * q * st.k(z), X = st.wx((x * W + (st.calm ? 0 : (st.t - 40) * v) + W * .2) % (W * 1.4) - W * .2, z), Y = st.wy(y * H, z); for(const [a, b, c] of [[-.36, .06, .20], [-.13, -.10, .28], [.14, -.03, .24], [.36, .08, .17], [.02, .10, .24]]) st.put(mine("cloud"), M.at(X + a * k, Y + b * k, z, c * k, c * k * .82, c * k * .5), [1, 1, 1], { gloss: 0, glow: .34, cast: false }); }
      for(const o of stuff) GROW[o.what](o, G, far);

      /* ---------- the train, going by ---------- */
      { const z = zAt(H * RAILS()), k = st.k(z), long = (wide ? Math.min(W * .15, H * .40) : W * .30) * k, q = long / 114, x0 = st.wx(0, z), x1 = st.wx(W, z), on = (a, t, c, o) => st.put(a, t, c, o), up = q * 9;
        st.put(m("box"), M.at(W / 2, G - q * 1.5, z, (x1 - x0) * 1.3, q * 5, q * 74), rgb("#c9bfae"), { kind: 14, gloss: .02, cast: false });
        const step = q * 26, n = Math.ceil((x1 - x0) * 1.2 / step); for(let i = 0; i < n; i++) st.put(m("box"), M.at(W / 2 + (i - n / 2) * step, G - q * 5, z, q * 10, q * 5, q * 62), rgb("#8a6440"), { gloss: .04 });
        for(const e of [-21, 21]) st.put(m("box"), M.at(W / 2, G - q * 8.5, z + e * q, (x1 - x0) * 1.3, q * 3.5, q * 4), rgb("#8b8f96"), { gloss: .7 });
        const span = (x1 - x0) + long * 5.2, speed = (x1 - x0) * .20, lap = span / speed + 4, a = st.calm ? 0 : (T - 1.5) % lap, x = x0 - long + a * speed, spin = a * speed / (15 * q); st.trainX = x;
        if(T > 1.5 && !st.calm){ const at = X => M.at(X, G - up, z, q); loco(on, at(x), spin); ["#3d7fa8", "#5aa855", "#e0a02c"].forEach((c, i) => truck(on, at(x - (118 + i * 106) * q), rgb(c), i, spin)); st.touch(x, G - 3, z, long * .55, .3);
          for(let i = 0; i < 8; i++){ const g = ((st.t * 1.6 + i) % 8) / 8, bx = x + 30 * q - g * 8 / 1.6 * speed * .55; if(bx > x0 - long * 3) st.puff(bx, G - up - 104 * q - g * 74 * q, z - 2, (7 + g * 19) * q, [1, 1, 1], .85 * (1 - g), 0); } } }

      /* ---------- who lives here ---------- */
      { const [to, y, sw] = grazes(), z = zAt(y), size = sw * st.k(z), walk = st.calm ? 1 : clamp((T - 1.2) / 2.2, 0, 1), from = W * 1.15, sx = from + (to - from) * walk, go_ = walk < 1;
        const h = pet.hop || off ? now() - Math.max(pet.hop || 0, off || 0) : 9, up = go_ ? Math.abs(Math.sin(T * 7)) * .13 : h < .5 ? Math.sin(h / .5 * Math.PI) * .45 : 0, graze = go_ || st.calm ? 0 : clamp(Math.sin(st.t * .7) * 3 - 1.6, 0, 1); pet.x = sx; pet.y = y; pet.w = size / st.k(z);
        const X = st.wx(sx, z); st.touch(X, G - 3.5, z, size * .42, .34 * (1 - up), .7); sheep(X, G - 4 - up * size, z, size, go_ ? 2.75 : 2.05, 0, up ? .5 : 0, 0, graze * .55 + wave(2.2) * .03); }
      gang.forEach((g, i) => {
        const z = zAt(g.y), k = st.k(z), t = T - .75 - i * .16, come = clamp(t / .72, 0, 1), side = (g.x < W / 2 ? -1 : 1) * (1 - come) * (g.w * 1.2 + Math.min(g.x, W - g.x));
        const jump = g.hop || off ? now() - Math.max(g.hop || 0, off ? off + i * .05 : 0) : 9, idle = (st.t + i * 2.1) % 8.4, up = come < 1 ? Math.abs(Math.sin(come * Math.PI * 2)) * .42 : jump >= 0 && jump < .52 ? Math.sin(jump / .52 * Math.PI) * .55 : !st.calm && idle < .5 ? Math.sin(idle / .5 * Math.PI) * .16 : 0;
        if(t > 0) stands(g.svg, st.wx(g.x + side, z), G - up * g.w * k * 1.1, z, g.w * k, { on: G - 3 });
      });
      /* bubbles from the pond further on */
      if(!st.calm) for(let i = 0; i < 9; i++){ const q = (st.t * .07 + i / 9) % 1, y = H * (1.0 - q * .95), z = 30 + i * 9; st.puff(st.wx(W * ((i * 37 % 100) / 100) + Math.sin(st.t * .8 + i * 2) * W * .02, z), st.wy(y, z), z, Math.min(W, H) * (.018 + (i % 3) * .008), HUES[i % 4], Math.min(1, (1 - q) * 3, q * 8) * .9, 1); }

      /* ---------- the button ---------- */
      { const b = st.rect(disc), z = 60, k = st.k(z), hit = go.classList.contains("down") || go.matches(":active") ? 1 : 0; if(dt && !st.calm){ press.v += ((hit - press.q) * 420 - press.v * 17) * dt; press.q += press.v * dt; } else press.q = hit;
        const beat = st.calm ? 0 : Math.max(0, Math.sin(st.t * 2.6)) ** 3 * .035, R = b.w / 2 * k * (st.calm ? 1 : pop(T - .35)) * (1 + beat) * (left > .1 ? 1 + (left - .1) * .5 : 1); if(R > 1){
          const X = st.wx(b.cx, z), Y = st.wy(b.cy, z), B = chain(M.at(X, Y, z), M.rx(H2 - .10), M.at(0, 0, 0, R)), deep = 1 - clamp(press.q, -.3, 1) * .45;
          st.puff(X, Y, z + R * .5, R * 1.9, [1, .97, .80], .55, 3);
          st.put(mine("dish"), B, WHITE, { gloss: .5, cast: false }); st.put(mine("cushion"), chain(B, M.at(0, -.06, 0, 1, deep, 1)), RED, { gloss: .65, cast: false });
          st.put(mine("play"), chain(B, M.at(.045, -.06 - .40 * deep, 0), M.rx(-H2)), WHITE, { gloss: .5, cast: false }); } }

      /* ---------- its name ---------- */
      for(const l of type){ if(l.ch === " ") continue;
        const z = 40, k = st.k(z), [h, hit] = drop(T - .10 - l.n * .055), ripple = !st.calm && T > 3 ? Math.max(0, Math.sin((st.t * 1.1 - l.n * .16) % 6.283 * 1)) ** 14 * .10 : 0, u = l.u * k, sq = hit * .16, up = h * (h > .11 ? (l.y + l.u * 40) / (l.u * 70) : 1) + ripple;
        st.letter(l.ch, st.wx(l.x, z), st.wy(l.y, z) - up * 70 * u, z, u * (1 + sq * .6), u * (1 - sq), PAINT[l.n % PAINT.length]); }
      if(left > 0) for(let i = 0; i < 60; i++){ const q = Math.min(1, left / .85), a = i * 2.4, v = .5 + (i * 7 % 6) * .14, b = st.rect(disc), z = 20, k = st.k(z), d = Math.max(W, H) * .42 * v; st.put(m("box"), chain(M.at(st.wx(b.cx + Math.cos(a) * d * q, z), st.wy(b.cy + Math.sin(a) * d * q * .8 + H * .30 * q * q, z), z), M.rx(q * 9 + i), M.rz(q * 7 + i), M.at(0, 0, 0, unit * .075 * k, unit * .050 * k, unit * .01)), PARTY[i % 5], { glow: .3, cast: false }); }
    }
  };
}
