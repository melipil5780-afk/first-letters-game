/* The birthday party, for real: a layer cake on a stand, with icing running down it,
 * candles that light the room when the lights go down, and a slice taken out for
 * every guest. Everything is where the page has it: see stage.js and party.js.
 */
import { M, chain, shape, rgb, mix, dice, clamp } from "./stage.js";

const WEDGES = 5, ARC = Math.PI * 2 / WEDGES, FRONT = -Math.PI / 2;
const ICING = { berry: "#f58bb0", cocoa: "#8d5b3b", lemon: "#ffd75a", blue: "#7fb6ee" }, CRUMB = { berry: "#ffc9d8", cocoa: "#6d432a", lemon: "#ffe9a6", blue: "#cfe4ff" };
/* one for each look (change.js): the tablecloth, its spots come with it, and the edge of it */
const CLOTH = [["#a9d8ea", "#8fc6dc"], ["#f8bccb", "#e79fb1"], ["#bfe2ae", "#a2cf8e"], ["#d3c3f1", "#b9a6e2"]];
const H2 = Math.PI / 2;
const CREAM = [1, .965, .90], GAY = ["#ef5d6c", "#ffd23f", "#4aa3df", "#5dbb63", "#a56de2"].map(rgb), WICK = ["#ef6f8a", "#5aa9e6", "#ffc845", "#7cc06f", "#b48be8"].map(rgb);
/* which way each slice looks, in the order they are eaten: the one nearest him first */
const TURN = [0, 1, -1, 2, -2];

/* an outline swept round one slice; [how far out, how high] from the middle to the bottom.
   The outline may depend on where round the cake it is, which is how icing runs */
function sweep(line, N = 14){
  const out = [], a = i => FRONT - ARC / 2 + ARC * i / N, rows = Array.from({ length: N + 3 }, (_, k) => k - 1).map(i => (typeof line === "function" ? line(((i / N) % 1 + 1) % 1 || (i === N ? 1 : 0)) : line).map(([r, y]) => [Math.cos(a(i)) * r, y, Math.sin(a(i)) * r]));
  const own = rows[0].length - 1; let first = 0, last = 0;
  for(let i = -1; i <= N; i++) for(let j = 0; j < own; j++) for(const t of [[rows[i + 1][j], rows[i + 2][j], rows[i + 2][j + 1]], [rows[i + 1][j], rows[i + 2][j + 1], rows[i + 1][j + 1]]]){
    const [p, q, s] = t, u = q.map((v, k) => v - p[k]), w = s.map((v, k) => v - p[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if(Math.hypot(...n) < 1e-9) continue;
    if(i < 0) first++; else if(i === N) last++;
    out.push(n[0] * p[0] + n[2] * p[2] - n[1] * .4 >= 0 ? t : [p, s, q]);
  }
  /* one strip more at each side, only so that the light runs on into the next slice, and then it goes */
  const v = shape.raw(out); return v.slice(first * 18, v.length - last * 18);
}
/* the two sides of a slice where the knife went */
function cut(y0, y1){
  const out = [];
  for(const e of [-1, 1]){ const a = FRONT + e * ARC / 2, c = Math.cos(a) * .985, s = Math.sin(a) * .985; out.push([[0, y0, 0], [c, y0, s], [c, y1, s]], [[0, y0, 0], [c, y1, s], [0, y1, 0]]); }
  return shape.raw(out);
}
const run = t => .30 + .40 * (.5 - .5 * Math.cos(t * 4 * Math.PI)) ** 1.6 * (t < .5 ? 1 : .62);

export const MAKE = {
  ball: () => shape.ball(12), dot: () => shape.ball(6), block: () => shape.box(1, 1, 1, .06, 1, false),
  coat: () => sweep([[0, -1], [.94, -1], [.982, -.95], [1, -.80], [1, -.14], [.985, 0]]),
  glaze: () => sweep(t => { const d = run(t); return [[0, -1.09], [.95, -1.09], [1.005, -1.05], [1.032, -.94], [1.034, -1 + d * .8], [1.028, -1 + d * .95], [.995, -1 + d]]; }, 22),
  crumb: () => cut(-.86, 0), filling: () => cut(-1.05, -.86),
  plate: () => shape.spin([[0, 0], [1.045, 0], [1.085, -.022], [1.10, -.030], [1.205, -.052], [1.222, -.034], [1.12, .05], [.34, .09], [.22, .16], [.22, .22], [.46, .30], [.48, .33], [0, .33]], 44, .6),
  rim: () => shape.tube(Array.from({ length: 41 }, (_, i) => { const a = i / 40 * 6.2832; return [Math.cos(a) * 1.208, -.046, Math.sin(a) * 1.208]; }), .015, 6),
  bowl: () => shape.spin([[0, 0], [.46, 0], [.50, -.05], [.80, -.32], [.96, -.66], [1.0, -.70], [.96, -.73], [.90, -.66], [.72, -.34], [0, -.20]], 30, .55),
  batter: () => shape.ball(13, p => { const r = Math.hypot(p[0], p[2]), a = Math.atan2(p[2], p[0]); return [p[0] * .88, p[1] * .16 + Math.sin(r * 9 - a) * .035 * r - (1 - r) ** 2 * .10, p[2] * .88]; }),
  spoon: () => shape.join([[shape.tube([[0, 0, 0], [0, -1, 0]], .055, 8), M.at()], [shape.ball(7), M.at(0, -1, 0, .075)]]),
  stick: () => shape.spin([[0, -1], [.86, -1], [1, -.985], [1, 0], [0, 0]], 16, .5),
  band: () => shape.tube(Array.from({ length: 18 }, (_, i) => { const a = i / 17 * 6.283; return [Math.cos(a), a / 6.283 * .9, Math.sin(a)]; }), .20, 6),
  flame: () => shape.spin([[0, -1.55], [.10, -1.25], [.27, -.85], [.43, -.40], [.48, -.05], [.40, .28], [.20, .46], [0, .50]], 16, .3),
  sprinkle: () => shape.tube([[-1, 0, 0], [-.6, 0, 0], [.6, 0, 0], [1, 0, 0]], q => q < .1 || q > .9 ? .24 : .40, 6),
  balloon: () => shape.ball(16, p => { const t = Math.max(0, p[1]); return [p[0] * (1 - t * t * .30), p[1] * 1.14, p[2] * (1 - t * t * .30)]; }),
  heart: () => shape.slab(Array.from({ length: 36 }, (_, i) => { const a = i / 36 * 6.2832; return [Math.sin(a) ** 3 * 1.12, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 14.6]; }), .70, .34),
  star: () => shape.slab(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * 6.2832, k = i / 4 % 2, r = 1.22 - .44 * (1 - Math.abs(1 - k)) ** .8; return [Math.sin(a) * r, -Math.cos(a) * r]; }), .62, .30),
  dome: () => shape.spin(Array.from({ length: 11 }, (_, i) => [Math.cos(i / 10 * H2), -Math.sin(i / 10 * H2)]), 24),
  crown: () => shape.join([[shape.spin([[.98, 0], [1, -.06], [1, -.44], [.92, -.44], [.92, 0]], 24, .5), M.at()], ...Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.2832 - 1.5708; return [shape.spin([[0, -.52], [.40, 0], [0, 0]], 8, .5), M.at(Math.cos(a) * .94, -.40, Math.sin(a) * .94)]; })]),
  knot: () => shape.spin([[0, -.6], [.35, 0], [.75, .7], [0, .5]], 10, .4), cord: () => shape.tube([[-1, 0, 0], [1, 0, 0]], 1, 6),
  tail: () => shape.tube(Array.from({ length: 22 }, (_, i) => { const k = i / 21; return [Math.sin(k * 8.2) * .075 * k ** .7, k, Math.cos(k * 6) * .03 * k]; }), .0125, 6),
  lip: () => shape.tube(Array.from({ length: 37 }, (_, i) => { const a = i / 36 * 6.2832; return [Math.cos(a) * .975, -.705, Math.sin(a) * .975]; }), .045, 8),
  flag: () => shape.slab([[-.5, 0], [.5, 0], [0, 1.05]], .10, .03),
  hat: () => shape.spin([[0, -1], [.02, -1], [.50, 0], [.47, .03], [0, .02]], 22, .5),
  table: () => { const o = []; for(const p of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) o.push(p[0], 0, p[1], 0, -1, 0); return o; },
  wall: () => { const o = []; for(const p of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) o.push(p[0], p[1], 0, 0, 0, -1); return o; },
  bow: () => shape.ball(9, p => { const x = (p[0] + 1) / 2, fat = Math.sin(Math.min(1, x * 1.06) ** .8 * 2.75) + .10; return [x, p[1] * fat * .34, p[2] * fat * .30]; })
};

export function birthday(world, place){
  let st, dusk = 0, near = new WeakMap(), born = new WeakMap();
  const put = (n, at, col, o) => st.put(st.mesh("cake-" + n, MAKE[n]), at, col, o);
  const age = (el, key) => { let b = born.get(el); if(!b) born.set(el, b = {}); if(b[key] == null) b[key] = st.t; return st.t - b[key]; };
  const forget = (el, key) => { const b = born.get(el); if(b) delete b[key]; };

  return {
    size(s){ st = s; },
    frame(s, dt){
      st = s; const g = place(), { W, H } = st; if(!g) return;
      const dark = world.classList.contains("dusk") ? 1 : 0; dusk += (dark - dusk) * (st.calm || !dt ? 1 : Math.min(1, dt * 2.8));
      const dim = (c, to = .30) => c.map((v, i) => v * (1 - dusk * (1 - to)) + dusk * [.055, .035, .12][i]), lerp = (a, b) => mix(a, b, dusk);
      st.F = Math.hypot(W, H) * 1.55; st.cx = W * .5 + (st.calm ? 0 : Math.sin(st.t * .22) * W * .03); st.cy = H * (g.wide ? -.14 : .13);
      const F = st.F, zc = F * .30, k = st.k(zc), R = g.w / 2 * k, X = st.wx(g.x, zc), zf = zc - R, Yb = st.wy(g.base, zf), Yt = st.wy(g.top, zc), LH = (Yb - Yt) / 3, T = Yb + g.stand * 1.25;
      const zb = zc + R * 1.35, zw = zb + F * .16, onTable = y => Math.min(zb - R * .15, F * ((T - st.cy) / Math.max(1, y - st.cy) - 1));      /* never past the back of the table */

      st.room = 1; st.stars = 0; st.orb = [g.x, H * .30, 0, 0]; st.sky = [[1, .9, .8], [1, .95, .88], [1, 1, 1]]; st.fog = [1, 1, 1, 0]; st.fogAt = [0, 0];
      st.sun = lerp([-.46, -.76, -.46], [.10, -.62, -.78]); st.sunC = lerp([.92, .84, .70], [.86, .60, .30]); st.skyC = lerp([.60, .60, .63], [.30, .27, .36]); st.gndC = lerp([.46, .40, .38], [.30, .20, .18]);
      st.unit = g.w * .15 * k; st.soft = 1.7; st.look = { c: [W / 2, (T + Yt) / 2, zc * .4], w: Math.max(W * .92, R * 2.2), h: H * .95, d: F * 3 };

      /* the wall, the bunting, and the table */
      put("wall", M.at(st.cx, H * .4, zw, W * 2.6, H * 2.6, 1), dim(rgb("#ffe6c4"), .26), { kind: 13, gloss: 0, cast: false });
      put("table", M.at(st.cx, T, -F * .75, W * 4, 1, zb + F * .75), dim(rgb(CLOTH[world.dataset.cloth | 0][0]), .34), { kind: 12, gloss: .16, cast: false });
      put("block", M.at(st.cx, T + 9 * k, zb, W * 8, 18 * k, 8 * k), dim(rgb(CLOTH[world.dataset.cloth | 0][1]), .34), { gloss: .1, cast: false });
      { const zs = zw - 26, n = g.wide ? 15 : 9, P = i => { const a = i / n * 2 - 1; return [st.wx(W / 2 + a * W * .54, zs), st.wy(H * .015 + (1 - a * a) * H * .055, zs)]; }, ks = st.k(zs);
        for(let i = 0; i < n; i++){ const [ax, ay] = P(i), [bx, by] = P(i + 1), l = Math.hypot(bx - ax, by - ay), r = Math.atan2(by - ay, bx - ax);
          put("cord", chain(M.at((ax + bx) / 2, (ay + by) / 2, zs), M.rz(r), M.at(0, 0, 0, l * .52, 1.5 * ks, 1.5 * ks)), dim([1, 1, 1], .4));
          put("flag", chain(M.at((ax + bx) / 2, (ay + by) / 2 + ks, zs), M.rz(r), M.rx(st.calm ? 0 : Math.sin(st.t * 1.1 + i) * .10), M.at(0, 0, 0, l * .78, l * .74, l * .78)), dim(GAY[i % 5], .38), { gloss: .15 }); } }

      /* the light of the candles, on the wall behind them and in the room */
      if(dusk > .02){ const n = world.querySelectorAll(".lit").length / 5; st.puff(X, Yt - g.w * .16 * k, zb + 4, R * 1.9, [1, .56, .20], .50 * dusk * n, 3); }

      /* two presents waiting at the back */
      [[-1, 0, 2, .62], [1, 4, 1, .50]].slice(0, g.wide ? 1 : 2).forEach(([e, a, b, s]) => {
        const z = zb - R * .30, w = R * s, x = X + e * R * 1.16, h = w * .9;
        put("block", M.at(x, T - h / 2, z, w, h, w), dim(GAY[a], .38), { gloss: .3 }); put("block", M.at(x, T - h / 2, z, w * .17, h * 1.02, w * 1.02), dim(GAY[b], .38), { gloss: .5 }); put("block", M.at(x, T - h / 2, z, w * 1.02, h * 1.02, w * .17), dim(GAY[b], .38), { gloss: .5 });
        for(const q of [-1, 1]) put("bow", chain(M.at(x, T - h, z), M.ry(q > 0 ? .3 : Math.PI - .3), M.rz(-.45), M.at(0, 0, 0, w * .42)), dim(GAY[b], .38), { gloss: .6 });
      });

      /* ---- the cake ---- */
      const cake = world.querySelector(".cake");
      if(cake){
        const layers = [...cake.querySelectorAll(".layer")], iced = cake.classList.contains("iced"), eaten = +cake.dataset.eaten || 0, there = i => i >= eaten, warm = .16 * dusk;
        put("plate", M.at(X, Yb, zc, R * .98), [.86, .89, .94], { gloss: .85, glow: warm * .6 });
        for(let i = 0; i < 30; i++){ const a = i / 30 * 6.2832; put("dot", M.at(X + Math.cos(a) * R * 1.13, Yb - R * .040, zc + Math.sin(a) * R * 1.13, R * .021, R * .007, R * .021), i % 2 ? [.98, .62, .72] : [.55, .78, .93], { gloss: .5, glow: warm * .6, cast: false }); } put("rim", M.at(X, Yb, zc, R * .98), [.98, .62, .72], { gloss: .6, glow: warm * .6 });
        const by = Object.fromEntries(TURN.map((t, i) => [(t + 5) % 5, i])), gap = i => { const t = (TURN[i] + 5) % 5; return !there(by[(t + 1) % 5]) || !there(by[(t + 4) % 5]); };
        let bob = [0, 1, 1];                                 /* how the top layer is moving, so that the icing moves with it */
        layers.forEach((l, n) => {
          const r = st.rect(l), fl = l.dataset.f, y = Yb - n * LH + (r.b - (g.base - n * g.lh)) * k, sx = R * r.w / g.w, sy = LH * r.h / g.lh; bob = [y - sy - (Yb - (n + 1) * LH), sx / R, sy / LH];
          for(let i = 0; i < WEDGES; i++) if(there(i)){
            const at = chain(M.at(X, y, zc), M.ry(-TURN[i] * ARC), M.at(0, 0, 0, sx, sy, sx));
            put("coat", at, rgb(ICING[fl]), { gloss: .34, glow: warm });
            if(gap(i)){ put("crumb", at, rgb(CRUMB[fl]), { kind: 8, gloss: .03, glow: warm }); put("filling", at, CREAM, { gloss: .2, glow: warm }); }
          }
        });
        if(iced) for(let i = 0; i < WEDGES; i++) if(there(i)){
          const turn = M.ry(-TURN[i] * ARC), pop = st.calm ? 1 : clamp(age(cake, "iced") * 3.4, 0, 1), o = { gloss: .5, glow: warm + .05 };
          put("glaze", chain(M.at(X, Yb - 2 * LH + bob[0] + (bob[2] - 1) * LH, zc), turn, M.at(0, 0, 0, R * bob[1] * (.985 + .015 * pop), LH * bob[2], R * bob[1] * (.985 + .015 * pop))), CREAM, o);
          for(let j = 0; j < 3; j++){                          /* cream round the top, a cherry on every other one */
            const a = FRONT + (j - 1) * ARC / 3, px = Math.cos(a) * R * .905, pz = Math.sin(a) * R * .905, q = R * .066 * pop;
            for(const [m, up] of [[1, 0], [.72, .62], [.40, 1.12]]) put("dot", chain(M.at(X, Yt + bob[0] - LH * .09 - up * q, zc), turn, M.at(px, 0, pz, q * m, q * m * .72, q * m)), CREAM, o);
            if(j === 1) put("dot", chain(M.at(X, Yt + bob[0] - LH * .09 - q * 1.55, zc), turn, M.at(px, 0, pz, q * .62)), rgb("#d9273f"), { gloss: .95, glow: warm });
          }
          for(let j = 0; j < 5; j++){ const a = FRONT + (j - 2) * ARC / 5; put("dot", chain(M.at(X, Yb - R * .025, zc), turn, M.at(Math.cos(a) * R * 1.01, 0, Math.sin(a) * R * 1.01, R * .058 * pop)), CREAM, o); }
        }

        /* sprinkles: each one is put back on to the cake just behind where it is on the screen */
        const tall = iced ? 3 : layers.length, Y0 = Yb - tall * LH - (iced ? LH * .09 : 0);
        if(tall) for(const el of cake.querySelectorAll(".sprinkle")){
          const sx = g.x + el.dataset.x * g.w, sy = +el.dataset.y, spin = +el.dataset.a, r = R * 1.02; let z = zc - R, a = 0;
          for(let i = 0; i < 3; i++){ a = Math.asin(clamp((st.wx(sx, z) - X) / r, -.98, .98)); z = zc - r * Math.cos(a); }
          let x = X + r * Math.sin(a), y, lie = false; const rim = st.cy + (Y0 - st.cy) / st.k(z);
          if(sy < rim){ z = Math.min(F * ((Y0 - st.cy) / Math.max(1, sy - st.cy) - 1), zc + R * .5); x = X + clamp(st.wx(sx, z) - X, -R * .84, R * .84); y = Y0 - 2; lie = true; a = Math.atan2(x - X, zc - z); }
          else y = Math.min(Yb - 4, st.wy(sy, z));
          if(eaten){ const t = ((Math.round(a / ARC) % 5) + 5) % 5; if(!there(by[t])) continue; }
          const drop = st.calm ? 0 : Math.max(0, 1 - age(el, "in") * 3.6) ** 2 * 80 * k, u = Math.max(3.2, g.w * .0125) * k;
          put("sprinkle", chain(M.at(x, y - drop, z), lie ? M.ry(spin) : chain(M.ry(-a), M.rz(spin)), M.at(0, 0, 0, u)), GAY[+el.dataset.c], { gloss: .5, glow: .10 + warm });
        }
      }

      /* the bowls he pours from */
      world.querySelectorAll(".bowl").forEach(b => {
        const r = st.rect(b), z = onTable(r.b - r.h * .12), kb = st.k(z), q = r.w * .47 * kb, x = st.wx(r.cx, z), c = rgb(ICING[b.dataset.f]); if(r.w < 3) return;
        put("bowl", M.at(x, T, z, q, q * 1.02, q), mix(c, [1, 1, 1], .74), { gloss: .8, glow: .13 }); put("lip", M.at(x, T, z, q, q * 1.02, q), mix(c, [1, 1, 1], .12), { gloss: .8, glow: .06 }); st.touch(x, T, z, q * .95, .55, .8); put("batter", M.at(x, T - q * .55, z, q), c, { gloss: .65 });
        put("spoon", chain(M.at(x + q * .20, T - q * .52, z), M.rz(.55), M.rx(.25), M.at(0, 0, 0, q * 1.02)), rgb("#d6a063"), { gloss: .25 });
      });
      /* the mix, out of its bowl, over the edge of the plate and down on top of the cake. It used to come up through the plate */
      for(const b of world.querySelectorAll(".blob")){
        const from = world.querySelector(`.bowl[data-f="${b.dataset.f}"]`), t = clamp((performance.now() - b.born) / b.ms, 0, 1), q = R * (.14 + .17 * t); if(!from) continue;
        const r = st.rect(from), zb0 = onTable(r.b - r.h * .12), kb = st.k(zb0), x0 = st.wx(r.cx, zb0), y0 = T - r.w * .30 * kb, y1 = Yb - b.dataset.n * LH - q * .5;
        put("ball", M.at(x0 + (X - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * (LH * 3 + R * .35), zb0 + (zc - zb0) * t, q, q * (.86 + .22 * Math.sin(t * Math.PI)), q), rgb(ICING[b.dataset.f]), { gloss: .7 });
      }

      /* ---- his letters: waiting on the table, candles on the cake, or guests in hats ---- */
      [...world.querySelectorAll(".cand")].forEach((b, i) => {
        const f = b.querySelector(".friend"), up = b.classList.contains("on"), r = st.rect(f), flying = up && r.b > g.top + g.w * .07;
        /* on its way up to the cake it stays in front of it and over the table: it used to go
           through the cloth and behind the icing, just as he had found it */
        const goal = flying ? Math.min(onTable(r.b), zc - R * 1.2) : up ? zc : onTable(b.offsetTop + b.offsetHeight * .965);
        let z = near.get(b); z = z == null || st.calm || !dt ? goal : flying ? Math.min(z, goal) : z + (goal - z) * Math.min(1, dt * 7); near.set(b, z);
        if(r.w < 3) return; st.friend(f, z, { free: .55 + .25 * dusk, ...(up ? {} : { on: T, sit: 1 }) });
        const kz = st.k(z), u = r.w / 100 * kz, eye = f._3d ? f._3d.eye : 50, x0 = st.wx(r.x, z), y0 = st.wy(r.y, z), hue = b.place == null ? i % 5 : b.place, back = z + 9 * u;
        if(up){
          put("stick", M.at(x0 + eye * u, y0 + 118 * u, back, 7.6 * u, 112 * u, 7.6 * u), [1, .98, .95], { gloss: .5, glow: .14 * dusk });
          for(let j = 0; j < 4; j++) put("band", M.at(x0 + eye * u, y0 + (9 + j * 9) * u, back, 7.1 * u, 8.6 * u, 7.1 * u), WICK[hue], { gloss: .5, glow: .2 * dusk });
          put("cord", chain(M.at(x0 + eye * u, y0 + 2 * u, back), M.rz(1.57), M.at(0, 0, 0, 5 * u, 1.1 * u, 1.1 * u)), [.18, .14, .12]);
          if(b.classList.contains("lit")){
            forget(b, "out"); const n = i * 2.1, q = st.calm ? 1 : clamp(age(b, "lit") * 5, 0, 1) * (1 + .07 * Math.sin(st.t * 11 + n) + .05 * Math.sin(st.t * 17.3 + n)), lean = st.calm ? 0 : Math.sin(st.t * 2.7 + n) * .11, fy = y0 - 5 * u;
            const at = chain(M.at(x0 + eye * u, fy, back), M.rz(lean), M.at(0, 0, 0, 18 * u * q));
            put("flame", at, [1, .60, .12], { glow: 1, cast: false }); put("flame", chain(at, M.at(0, .10, -.42, .56)), [1, .92, .52], { glow: 1, cast: false });
            st.puff(x0 + eye * u, fy - 5 * u, back - 12 * u, (46 + 66 * dusk) * u * (.94 + .06 * q), [1, .72, .26], (.26 + .30 * dusk) * q, 3);
          } else forget(b, "lit");
          if(b.classList.contains("out") && !st.calm){ const a = age(b, "out"); for(let j = 0; j < 6; j++){ const t = a * .9 - j * .10; if(t > 0 && t < 1) st.puff(x0 + eye * u + Math.sin(t * 6 + j) * 6 * u, y0 - (4 + t * 74) * u, back, (4 + t * 13) * u, [.93, .93, .97], .75 * (1 - t), 0); } }
        }
        if(b.classList.contains("guest") && !(f._3d && f._3d.dress > .25)){
          /* on top of its eyes and not down over them: with half of each one gone it looked cross */
          const hy = y0 + ((f._3d ? f._3d.eyeY : 40) - 19) * u, kind = world.dataset.hats | 0;
          if(kind === 1){ const at = chain(M.at(x0 + eye * u, hy, z + 5 * u), M.rz(i % 2 ? .08 : -.08), M.at(0, 0, 0, 21 * u, 24 * u, 17 * u)); put("crown", at, rgb("#ffc93a"), { gloss: .9, glow: .06 }); for(const a of [-.9, 0, .9]) put("ball", chain(at, M.at(Math.sin(a) * .98, -.22, -Math.cos(a) * .98, .13)), GAY[(hue + (a ? 1 : 3)) % 5], { gloss: .9 }); }
          else if(kind === 2){ const at = M.at(x0 + eye * u, hy, z + 5 * u), c = GAY[(hue + 2) % 5]; put("dome", chain(at, M.at(0, 0, 0, 19 * u, 19 * u, 16 * u)), c, { gloss: .5 }); put("ball", chain(at, M.at(0, 0, -2 * u, 21 * u, 2.6 * u, 18 * u)), mix(c, [1, 1, 1], .45), { gloss: .4 });      /* a cap with a propeller */
            put("ball", chain(at, M.at(0, -21 * u, 0, 2 * u, 5 * u, 2 * u)), [1, 1, 1], { gloss: .4 }); const a = st.calm ? .5 : st.t * 5 + i; for(const q of [-1, 1]) put("ball", chain(at, M.at(0, -26 * u, 0), M.ry(a), M.at(q * 10 * u, 0, 0, 10 * u, 2.2 * u, 4.4 * u)), GAY[(hue + (q > 0 ? 4 : 1)) % 5], { gloss: .5 }); put("ball", chain(at, M.at(0, -26 * u, 0, 3 * u)), [1, 1, 1], { gloss: .6 }); }
          else { put("hat", chain(M.at(x0 + eye * u, hy, z + 5 * u), M.rz(i % 2 ? .10 : -.10), M.at(0, 0, 0, 34 * u, 40 * u, 34 * u)), GAY[(hue + 2) % 5], { gloss: .35 });
          put("ball", chain(M.at(x0 + eye * u, hy, z + 5 * u), M.rz(i % 2 ? .10 : -.10), M.at(0, -41 * u, 0, 5.4 * u)), [1, 1, 1], { gloss: .1 }); }
        }
      });

      /* a slice, on its way to someone */
      for(const e of world.querySelectorAll(".slice")){
        /* out of the cake where it was, up over the edge of the plate, and down on the table beside whoever it is for.
           It went through the plate, and then stood half in the table */
        const r = st.rect(e), t = clamp((performance.now() - e.born) / e.ms, 0, 1), s = t * t * (3 - 2 * t), z1 = onTable(e.at.y), k1 = st.k(z1), q1 = r.w * 1.02 * k1, h1 = r.h * .27 * k1, x1 = st.wx(e.at.x, z1); if(r.w < 3) continue;
        const q = R + (q1 - R) * s, h = LH + (h1 - LH) * s, x = X + (x1 - X) * s, y = Yb + (T - 1 - Yb) * s - Math.sin(t * Math.PI) * (LH * 2.2 + R * .25), z = zc + (z1 - zc) * s, turn = M.ry(-TURN[e.dataset.i] * ARC * (1 - s) + .95 * s);
        if(t > .7) st.touch(x, T, z, q * .62, .40 * (t - .7) / .3, .7);
        [...world.querySelectorAll(".layer")].forEach((l, n) => { const at = chain(M.at(x, y - n * h, z), turn, M.at(0, 0, q * .5 * s), M.at(0, 0, 0, q, h, q)); put("coat", at, rgb(ICING[l.dataset.f]), { gloss: .3 }); put("crumb", at, rgb(CRUMB[l.dataset.f]), { kind: 8, gloss: .03 }); put("filling", at, CREAM, { gloss: .2 });
          if(n === 2) put("glaze", at, CREAM, { gloss: .5 }); });
      }
      for(const p of world.querySelectorAll(".treat .pic")){ const r = st.rect(p), im = p.querySelector("svg"), z = 0, d = im ? st.drawing("w" + p.innerHTML.length + p.textContent, im.innerHTML, "-30 -24 160 140") : st.emoji(p.textContent); if(r.w > 2) st.picture(d, st.wx(r.cx, z), st.wy(r.cy, z), z, r.w / 100, true, 1, true); }

      /* balloons, and the bits of one he has popped */
      let nth = 0;
      for(const b of world.querySelectorAll(".float")){
        const r = st.rect(b.firstChild), z = zb - R * .05 - (nth++ % 5) * R * .09, kb = st.k(z), q = r.w * .47 * kb, c = GAY[+b.dataset.c], x = st.wx(r.cx, z), y = st.wy(r.y + r.h * .44, z), sway = st.calm ? 0 : Math.sin(st.t * .9 + r.w + +b.dataset.c * 2) * .07; if(r.w < 3) continue;
        const at = chain(M.at(x, y, z), M.rz(sway)); put(["balloon", "heart", "star"][world.dataset.balloon | 0], chain(at, M.at(0, 0, 0, q)), dim(c, .45), { gloss: .95, cast: false }); put("knot", chain(at, M.at(0, q * 1.18, 0, q * .13)), dim(c, .4), { gloss: .5, cast: false });
        put("tail", chain(at, M.at(0, q * 1.24, 0), M.rz(st.calm ? 0 : Math.sin(st.t * .9 + r.w + +b.dataset.c * 2 - .9) * .10), M.at(0, 0, 0, q * 1.75)), dim([1, 1, 1], .4), { gloss: .2, glow: .12 * (1 - dusk), cast: false });      /* one string: it was five bits of one, and looked it */
      }
      for(const e of world.querySelectorAll(".scrap")){ const r = st.rect(e), z = zc, q = r.w * .5 * st.k(z); if(q > .5) put("dot", M.at(st.wx(r.cx, z), st.wy(r.cy, z), z, q, q * .8, q * .3), GAY[+e.dataset.c], { gloss: .8, cast: false }); }
    }
  };
}
