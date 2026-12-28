/* The snow plow, for real: a snowy yard seen from above, the way he sees his own cars on
 * the floor. A letter is a road in it, and the snow lies deep on top.
 *
 * The ground is the glass itself (z = 0), and things stand up out of it towards him, leaning
 * back a little so that he sees their fronts. The snow is one flat sheet that is lit as if it
 * were deep: see kind 15 in stage.js. plow.js knows where everything is; this only draws it.
 */
import { M, chain, shape, rgb, hsl, mix, dice, clamp } from "./stage.js";

const H2 = Math.PI / 2, WHITE = [.96, .98, 1], RED = rgb("#e23f36"), SUN = rgb("#ffc62e"), DARK = [.13, .12, .13], IRON = rgb("#4a4e55");

const MAKE = {
  dome: () => shape.spin(Array.from({ length: 11 }, (_, i) => [Math.cos(i / 10 * H2), -Math.sin(i / 10 * H2)]), 30),
  arch: () => shape.slab([[-1, 0], ...Array.from({ length: 13 }, (_, i) => [-Math.cos(i / 12 * Math.PI), -.45 - .55 * Math.sin(i / 12 * Math.PI)]), [1, 0]], 1, .06),
  ball: () => shape.ball(12), lump: () => shape.ball(8), dot: () => shape.ball(5), block: () => shape.box(1, 1, 1, .06), soft: () => shape.box(1, 1, 1, .2),
  wall: () => { const o = []; for(const p of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) o.push(p[0], p[1], 0, 0, 0, -1); return o; },
  wheel: () => shape.spin([[0, -.5], [.80, -.5], [1, -.32], [1, .32], [.80, .5], [0, .5]], 18, .6), cone: () => shape.spin([[0, 0], [.92, 0], [1, -.05], [.96, -.12], [.03, -1], [0, -1]], 20, .6),
  stick: () => shape.spin([[0, 0], [1, 0], [1, -1], [0, -1]], 10, .6), gable: () => shape.raw([[[-1, 0, -1], [0, -1, -1], [1, 0, -1]], [[-1, 0, 1], [1, 0, 1], [0, -1, 1]], [[-1, 0, -1], [-1, 0, 1], [0, -1, 1]], [[-1, 0, -1], [0, -1, 1], [0, -1, -1]], [[1, 0, -1], [0, -1, -1], [0, -1, 1]], [[1, 0, -1], [0, -1, 1], [1, 0, 1]]]),
  /* the blade: a bent plate, hollow side forwards */
  blade: () => { const o = [], n = 9, P = (i, j, b) => { const a = -.95 + i / n * 1.9; return [Math.cos(a) * -.22 + .16 + (b ? -.05 : 0), Math.sin(a) * .5 - .5, j]; };
    for(let i = 0; i < n; i++) for(const [b, f] of [[0, 1], [1, -1]]){ const q = [P(i, -.5, b), P(i + 1, -.5, b), P(i + 1, .5, b), P(i, .5, b)]; o.push(f > 0 ? [q[0], q[1], q[2]] : [q[0], q[2], q[1]], f > 0 ? [q[0], q[2], q[3]] : [q[0], q[3], q[2]]); }
    for(const z of [-.5, .5]) for(let i = 0; i < n; i++){ const a = P(i, z, 0), b = P(i + 1, z, 0), c = P(i + 1, z, 1), d = P(i, z, 1); o.push([a, b, c], [a, c, d]); }
    for(const i of [0, n]){ const a = P(i, -.5, 0), b = P(i, .5, 0), c = P(i, .5, 1), d = P(i, -.5, 1); o.push([a, b, c], [a, c, d]); } return shape.raw(o); },
  arrow: () => shape.join([[shape.box(1.25, .42, .30, .12), chain(M.at(-.06, -.33, 0), M.rz(.78))], [shape.box(1.25, .42, .30, .12), chain(M.at(-.06, .33, 0), M.rz(-.78))]])
};

/* The truck: long the way x goes, and up is -y. `put` gets the name of a shape, where, and its colour.
   `run`: how far it has driven, `blade`: 0 down, 1 up, `lamp`: how bright the one on top is */
export const PLOW = MAKE;
/* its paint, one for each look (change.js): where the driver sits, and what it carries the sand in */
export const COATS = [["#e23f36", "#ffc62e"], ["#2f86c9", "#ffc62e"], ["#3f9d52", "#fff0c9"], ["#8a5cc2", "#ff9fb8"]];
const HATS = [["#2f86c9", "#e23f36"], ["#2b2a30", "#3f9d52"], ["#ffc62e", "#2f86c9"], ["#a34fb5", "#ffb02e"]];      /* the hat, the scarf */
export function plowTruck(put, run, blade, on, look = 0){
  const [RED, SUN] = COATS[look].map(rgb);
  const P = (n, x, y, z, w, h, d, c, o = {}) => put(n, M.at(x, y, z, w, h, d), c, o), G = { gloss: .7 };
  P("block", -.02, -.19, 0, 1.06, .10, .38, IRON, { gloss: .3 });
  for(const x of [-.36, .27]) for(const z of [-.27, .27]){ put("wheel", chain(M.at(x, -.16, z), M.rx(H2), M.ry(-run * .12), M.at(0, 0, 0, .165, .13, .165)), DARK, { gloss: .1 }); P("dot", x, -.16, z * 1.26, .075, .075, .03, WHITE, { gloss: .5 }); }
  /* what it carries: a tub of sand */
  P("soft", -.26, -.40, 0, .60, .34, .56, SUN, G); P("lump", -.26, -.55, 0, .25, .10, .23, rgb("#cfa766"), { kind: 5, gloss: .02 });
  /* where the driver sits */
  P("soft", .27, -.36, 0, .42, .32, .54, RED, G); P("soft", .21, -.60, 0, .32, .30, .48, RED, G); P("soft", .20, -.765, 0, .36, .05, .52, WHITE, { gloss: .4 });
  P("block", .368, -.60, 0, .03, .20, .40, rgb("#8fd3f2"), { gloss: .95 }); for(const z of [-.245, .245]) P("block", .23, -.61, z, .19, .17, .02, rgb("#8fd3f2"), { gloss: .95 });
  for(const z of [-.17, .17]){ P("dot", .485, -.36, z, .045, .055, .055, [1, .95, .7], { glow: .8 }); }
  /* the lamp on top, going round */
  P("dot", .20, -.83, 0, .075, .085, .075, mix(rgb("#f08a1f"), [1, .85, .3], on), { glow: .25 + on * .6, gloss: .8 });
  /* the blade, and what it pushes */
  const b = chain(M.at(.72, -.02 - blade * .15, 0), M.rz(-blade * .18)); for(const z of [-.14, .14]) put("block", M.at(.60, -.20 - blade * .06, z, .26, .05, .05), IRON, { gloss: .4 });
  put("blade", chain(b, M.at(0, 0, 0, 1, .36, .90)), rgb("#ff9d1c"), { gloss: .6 });
  return on;
}

export function snowfield(world, game){
  let st, bits = [], puffed = 0, coverAt = -1, melt = 0, left = null, seenAt = new WeakMap(), load = 0;
  const m = n => st.mesh("snow_" + n, MAKE[n]);

  /* standing in the snow at x, y, `lean`ing back: 0 is upright on the screen, H2 is flat, seen from right above */
  const stand = (x, y, s, lean) => chain(M.at(x, y, 0), M.rx(lean), M.at(0, 0, 0, s));

  function fir(x, y, s, n){
    const t = chain(stand(x, y, s, .80), M.ry(n)), sway = st.calm ? 0 : Math.sin(st.t * .9 + n * 3) * .02, c = rgb(n % 2 > 1 ? "#3f8a70" : "#4c9a7d");
    st.put(m("stick"), chain(t, M.at(0, 0, 0, .10, .34, .10)), rgb("#8a6040"), { gloss: .04 });
    for(const [h, w, tall] of [[.16, .46, .58], [.46, .37, .52], [.76, .27, .48]]){ const k = chain(t, M.at(sway * h, -h, 0)); st.put(m("cone"), chain(k, M.at(0, 0, 0, w, tall, w)), c, { gloss: .05 }); st.put(m("cone"), chain(k, M.at(0, -tall * .34, 0, w * .73, tall * .72, w * .73)), WHITE, { gloss: .1 }); }
  }
  function cabin(x, y, s){
    const t = stand(x, y, s, .62), P = (q, c, o) => st.put(m(q[0]), chain(t, M.at(...q.slice(1))), c, o);
    P(["block", 0, -.30, 0, .95, .62, .62], rgb("#d98a4e"), { kind: 3, a: 0, b: 2.2, gloss: .05 });
    st.put(m("gable"), chain(t, M.at(0, -.58, 0), M.ry(H2), M.at(0, 0, 0, .44, .40, .60)), rgb("#c4473a"), { gloss: .15 });
    for(const e of [-1, 1]) for(let i = 0; i < 7; i++) P(["lump", (i - 3) * .165, -.93 + (i % 2) * .03, e * .10 - .02, .115, .075 + (i % 3) * .015, .15], WHITE, { gloss: .08 });
    for(let i = 0; i < 8; i++) P(["lump", (i - 3.5) * .155, -.585, -.43, .095, .05, .06], WHITE, { gloss: .08 });
    P(["block", .27, -.88, .06, .14, .36, .14], rgb("#b5624a")); P(["soft", .27, -1.07, .06, .19, .07, .19], WHITE);
    P(["block", 0, -.20, -.31, .21, .40, .04], RED, { gloss: .3 }); P(["dot", .06, -.20, -.34, .018], SUN, { gloss: .8 });
    for(const e of [-.31, .31]){ P(["block", e, -.34, -.305, .22, .24, .04], WHITE); P(["block", e, -.34, -.325, .165, .185, .02], rgb("#ffd873"), { glow: .75 }); P(["soft", e, -.21, -.34, .26, .05, .07], WHITE); }
    if(!st.calm) for(let i = 0; i < 4; i++){ const a = (st.t * .2 + i / 4) % 1; st.puff(x + s * (.27 + a * .16), y - s * (.98 + a * .55), -s * .7, s * (.05 + a * .11), [1, 1, 1], .6 * (1 - a), 0); }
  }

  /* or somebody else lives there: change.js */
  function igloo(x, y, s){
    const t = stand(x, y, s, .60), P = (q, x, y, z, w, h, d, c, o = { gloss: .25 }) => st.put(m(q), chain(t, M.at(x, y, z, w, h, d)), c, o), ICE = [.90, .95, 1], GAP = rgb("#9dc0de"), R = .58, HI = .62;
    P("dome", 0, 0, 0, R, HI, R * .9, ICE);
    /* the blocks it is built of: a line round it at each row, and short ones between */
    const wide = h => Math.sqrt(1 - (h / HI) ** 2) * R; for(const h of [.17, .34, .49]) P("wheel", 0, -h, 0, wide(h) + .006, .018, (wide(h) + .006) * .9, GAP, { gloss: .05 });
    [[.085, 0], [.255, .5], [.415, 0]].forEach(([h, o]) => { const w = wide(h) + .004; for(let i = -3; i <= 3; i++){ const a = (i + o) * .50; if(Math.abs(a) < 1.45) P("block", Math.sin(a) * w, -h, -Math.cos(a) * w * .9, .016, .155, .020, GAP, { gloss: .05 }); } });
    /* the way in */
    P("arch", 0, 0, -.60, .25, .36, .34, ICE); P("arch", 0, 0, -.785, .165, .265, .03, rgb("#41658a"), { gloss: .05 });
    st.put(m("stick"), chain(t, M.at(.10, -.68, 0, .014, .30, .014)), rgb("#8a6040")); P("soft", .20, -.90, 0, .19, .12, .02, RED, { gloss: .2 });
  }
  function barn(x, y, s){
    const t = stand(x, y, s, .62), P = (q, x, y, z, w, h, d, c, o = { gloss: .1 }) => st.put(m(q), chain(t, M.at(x, y, z, w, h, d)), c, o), W = [1, .97, .92], PAINT = rgb("#3b86b8");
    P("block", 0, -.29, 0, .92, .60, .62, PAINT); st.put(m("gable"), chain(t, M.at(0, -.56, 0), M.ry(H2), M.at(0, 0, 0, .44, .40, .58)), rgb("#8a5a3c"));
    for(const e of [-1, 1]) for(let i = 0; i < 7; i++) P("lump", (i - 3) * .160, -.91 + (i % 2) * .03, e * .10 - .02, .112, .075 + (i % 3) * .015, .15, WHITE, { gloss: .08 });
    P("block", 0, -.22, -.31, .40, .42, .04, W); for(const e of [-1, 1]){ P("block", e * .092, -.215, -.33, .165, .37, .03, RED); st.put(m("block"), chain(t, M.at(e * .092, -.215, -.35), M.rz(e * 1.12), M.at(0, 0, 0, .36, .030, .02)), W, { gloss: .1 }); }
    for(const e of [-.34, .34]){ P("block", e, -.36, -.305, .17, .19, .04, W); P("block", e, -.36, -.325, .12, .14, .02, rgb("#ffd873"), { glow: .75 }); }
    P("soft", -.60, -.10, -.18, .24, .20, .26, rgb("#e6bf5a"), { kind: 5, gloss: .02 }); P("soft", -.60, -.215, -.18, .25, .05, .27, WHITE);
  }
  function windmill(x, y, s){
    const t = stand(x, y, s, .50), P = (q, x, y, z, w, h, d, c, o = { gloss: .1 }) => st.put(m(q), chain(t, M.at(x, y, z, w, h, d)), c, o);
    P("wheel", 0, -.20, 0, .30, .42, .30, rgb("#fbf0dc")); P("wheel", 0, -.54, 0, .245, .34, .245, rgb("#fbf0dc")); P("wheel", 0, -.72, 0, .275, .05, .275, rgb("#c4473a")); P("cone", 0, -.72, 0, .27, .30, .27, rgb("#c4473a"));
    P("block", 0, -.15, -.30, .15, .28, .05, rgb("#3b86b8")); P("block", 0, -.47, -.245, .11, .12, .03, rgb("#ffd873"), { glow: .75 });
    for(const q of [[0, -.01, -.27, .19], [-.28, -.02, -.16, .15], [.28, -.02, -.16, .15]]) P("lump", q[0], q[1], q[2], q[3], .06, .10, WHITE, { gloss: .08 });
    const turn = st.calm ? .4 : st.t * .7; for(let i = 0; i < 4; i++){ const a = chain(t, M.at(0, -.70, -.33), M.rz(turn + i * H2)); st.put(m("block"), chain(a, M.at(0, -.26, 0, .030, .52, .025)), rgb("#8a6040")); st.put(m("block"), chain(a, M.at(.062, -.31, .005, .105, .38, .014)), i % 2 ? [1, .97, .92] : RED, { gloss: .15 }); }
    P("dot", 0, -.70, -.36, .045, .045, .04, SUN, { gloss: .6 });
  }

  /* bigger than the road is wide: he has to see that it is a truck */
  function truck(T, k){
    const s = 31 * k * (1 + T.up * .06), wag = T.wag * Math.sin(st.t * 40) * .05, a = T.a + wag, tilt = .30, high = T.up * 16 * k + s * .16;
    const t = chain(M.at(T.x - Math.cos(a) * s * .70, T.y - Math.sin(a) * s * .70, -high), M.rx(H2 - tilt), M.ry(a), M.at(0, st.calm || !T.trip && T.blade > .5 ? 0 : Math.sin(st.t * 38) * .006, 0, s));
    const on = plowTruck((n, q, c, o) => st.put(m(n), chain(t, q), c, o), T.run, T.blade, st.calm ? .5 : .5 + .5 * Math.sin(st.t * 7), world.dataset.truck | 0);
    { const q = chain(t, M.at(.20, -.86, 0)); st.puff(q[3], q[7], q[11] - s * .1, s * (.22 + on * .16), [1, .72, .2], .50 * on, 3); }
    load += (clamp(T.blade < .5 ? .35 + T.load / 60 : 0, 0, 1) - load) * Math.min(1, st.dt * 7);
    if(load > .04) for(let i = 0; i < 9; i++){ const e = (i - 4) / 4, r = dice(i + 5), z = e * .40, w = load * (.10 + .08 * (1 - e * e) + r() * .03); st.put(m("lump"), chain(t, M.at(.86 + r() * .06, -w * .5 - .03, z), M.rz(-T.run * .10 + i), M.at(0, 0, 0, w, w * .9, w)), WHITE, { kind: 5, gloss: .08 }); }
    return { s, a };
  }

  /* a woolly one, a tall one, a bucket, and a woolly one with a great big bobble */
  function hat(t, c){
    const w = world.dataset.man | 0, P = (q, y, a, b, col, o = { gloss: .15 }) => st.put(m(q), chain(t, M.at(0, y, 0, a, b, a)), col, o);
    if(w === 1){ P("wheel", -.015, .165, .028, c); P("wheel", -.115, .100, .19, c); P("wheel", -.050, .104, .035, rgb("#e23f36")); }
    else if(w === 2){ P("wheel", -.095, .104, .19, c, { gloss: .6 }); P("wheel", -.018, .124, .032, mix(c, [1, 1, 1], .35), { gloss: .6 }); P("wheel", -.150, .107, .024, mix(c, [1, 1, 1], .35), { gloss: .6 }); }
    else { P("wheel", -.03, .128, .05, w ? mix(c, [1, 1, 1], .30) : c); P("ball", -.055, .108, .095, c); P("dot", w ? -.170 : -.155, w ? .062 : .040, w ? .062 : .040, WHITE); }
  }

  /* three balls, and then his hat, his nose and his scarf: how many depends on what he has dug out */
  function snowman(el, g){
    const n = +el.dataset.n, r = st.rect(el), s = g.man.s, x = r.cx, y = g.man.y, lift = Math.max(0, g.man.y - r.b), age = el.at ? (performance.now() - el.at) / 1000 : 9;
    const t = stand(x, y - lift, s, .22), sq = st.calm || age > .5 ? 0 : Math.sin(age / .5 * Math.PI * 2) * .10 * (1 - age / .5), P = (q, x, y, z, w, h, d, c, o = {}) => st.put(m(q), chain(t, M.at(x, y * (1 - sq), z, w * (1 + sq), h * (1 - sq), d)), c, o);
    st.touch(x, y, -2, s * .30, n ? .30 : 0, .4);
    const BALLS = [[.19, .235], [.52, .175], [.775, .130]];
    BALLS.forEach(([h, k], i) => {
      if(i >= n) return; const fresh = i === n - 1 && !st.calm && age < .32, drop = fresh ? (1 - age / .32) ** 2 * .9 : 0;
      P("ball", 0, -h - drop, 0, k, k * .96, k, WHITE, { gloss: .12 });
    });
    /* his things lie ready in the snow until there is a head to put them on */
    const [HAT, SCARF] = HATS[world.dataset.man | 0].map(rgb);
    if(n < 3 || age < .3){ hat(stand(x - s * (n ? .30 : .04), y - s * .06, s, .9), HAT); st.put(m("cone"), chain(M.at(x - s * (n ? .36 : .18), y - s * .005, -s * .03), M.rz(-1.9), M.at(0, 0, 0, .030 * s, .14 * s, .030 * s)), rgb("#f0862b"), { gloss: .3 }); }
    if(n < 1) return;
    if(n > 1) for(const h of [.46, .58]) P("dot", 0, -h, -.172, .020, .020, .012, DARK, { gloss: .4 });
    if(n > 2 && age > .3){
      for(const e of [-1, 1]){ P("dot", e * .048, -.80, -.118, .018, .022, .012, DARK, { gloss: .7 }); }
      for(const [a, b] of [[-.052, -.735], [-.028, -.722], [0, -.717], [.028, -.722], [.052, -.735]]) P("dot", a, b, -.120, .009, .009, .007, DARK);
      st.put(m("cone"), chain(t, M.at(0, -.765, -.115), M.rx(H2 * .92), M.at(0, 0, 0, .028, .13, .028)), rgb("#f0862b"), { gloss: .3 });
      P("wheel", 0, -.665, 0, .145, .07, .145, SCARF, { gloss: .1 }); st.put(m("soft"), chain(t, M.at(.085, -.585, -.145), M.rz(-.12), M.at(0, 0, 0, .065, .16, .035)), SCARF, { gloss: .1 });
      hat(chain(t, M.at(0, -.845, 0)), HAT);
      for(const e of [-1, 1]){ const w = st.calm ? 0 : Math.sin(st.t * 3 + e) * .10; st.put(m("stick"), chain(t, M.at(e * .15, -.56, 0), M.rz(e * (1.05 + w)), M.at(0, 0, 0, .012, .24, .012)), rgb("#8a6040")); }
    }
  }

  return {
    size(s){ st = s; },
    frame(s, dt){
      st = s; const g = game.geo, { W, H } = st; if(!g) return; const S = Math.min(W, H), job = game.job, plot = game.plot, T = game.truck, k = g.k;
      st.F = Math.hypot(W, H) * 1.15; st.cx = W / 2; st.cy = H * .46; st.room = 1; st.sky = [WHITE, WHITE, WHITE]; st.fog = [1, 1, 1, 0]; st.orb = [0, 0, 0, 0];
      st.sun = [-.52, -.58, -.70]; st.sunC = [.80, .70, .56]; st.skyC = [.40, .49, .63]; st.gndC = [.46, .52, .62]; st.unit = S * .16; st.soft = 1.6;
      st.look = { c: [W / 2, H / 2, 0], w: W * .5 + S * .55, h: H * .5 + S * .55, d: S * 2.4 };

      /* the snow, and the letter in it. The dip it stood in fills up again as she tells him about it */
      const under = plot && plot.classList.contains("under"), free = plot && plot.classList.contains("free");
      melt += ((job && job.melt ? 1 : 0) - melt) * (dt ? Math.min(1, dt * 9) : 1); if(!job || !job.melt) melt = job ? 0 : melt;
      if(job && !free){ if(under || job.cover) left = { ch: job.ch, hue: job.hue, dent: [.95, .72, .45][job.show ? 1 : job.help === 2 ? 0 : job.help ? 1 : 2] }; } else if(left){ left.dent -= dt * .5; if(left.dent <= 0) left = null; }
      if(left) st.snow = { at: [g.x, g.y, k, 1], glyph: st.glyph(left.ch), done: game.done(), col: hsl(left.hue, .80, .52), dent: Math.max(0, left.dent), melt: free || !job ? 0 : melt };
      else st.snow = { at: [g.x, g.y, k, 0], col: [0, 0, 0], dent: 0, melt: 0 };
      st.put(m("wall"), M.at(W / 2, H / 2, 0, W * .62, H * .62, 1), [.945, .965, .99], { kind: 15, cast: false });

      /* round the edge */
      const trees = g.wide ? [[.03, .20, .15], [.245, .10, .13], [.20, .98, .15], [.985, .62, .16], [.80, .14, .12], [.70, 1.0, .13]] : [[.05, .125, .25], [.215, .05, .17], [.985, .235, .20], [-.01, .42, .20], [1.02, .60, .20], [-.01, .74, .18]];
      trees.forEach(([x, y, q], i) => fir(x * W, y * H, q * S, i * 1.7 + .3)); const home = [cabin, igloo, barn, windmill][world.dataset.house | 0]; if(g.wide) home(W * .92, H * .20, S * .24); else home(W * .40, H * .125, S * .25);

      /* the letters: to choose from, in the middle, and at home by the snowman */
      for(const b of world.querySelectorAll(".cand")){
        const f = b.querySelector(".friend"); if(!f || b.classList.contains("under")) continue;
        const big = b.classList.contains("plot"), fall = big && b.classList.contains("falling"); st.friend(f, -S * (fall ? .012 : .03), { thick: big ? 12 : 10 });
      }
      if(T.load === undefined || !job || game.phase !== "plow") T.load = 0; else T.load = job.s;
      if(g) truck(T, k);
      const man = world.querySelector(".snowman"); if(man) snowman(man, g);

      /* down comes the snow: big soft lumps, and they are gone where they land */
      const falling = plot && plot.classList.contains("falling") && !free;
      if(falling){ if(coverAt < 0) coverAt = st.t; const a = (st.t - coverAt) / (game.FALL / 1000);
        if(a < 1.25 && !st.calm) for(let i = 0; i < 60; i++){ const r = dice(i + 60), x = g.x + g.w * (.12 + r() * .76), y = g.y + g.w * 1.3 * (.24 + r() * .72), on = r() * .35, q = (a - on) / .55, R = S * (.035 + r() * .04); if(q < 0 || q > 1.25) continue; const z = q < 1 ? -S * 1.3 * (1 - q * q) - R * .4 : 0; if(q < 1) st.put(m("lump"), M.at(x, y - (1 - q) * S * .55, z, R), WHITE, { gloss: .08 }); else st.puff(x, y, -R, R * (1 + (q - 1) * 5), [1, 1, 1], .8 * (1 - (q - 1) * 4), 0); }
      } else coverAt = -1;

      /* thrown up by the blade, to both sides */
      if(job && job.puff !== puffed){ if(job.puff && !st.calm) for(let i = 0; i < 7; i++){ const e = i % 2 ? 1 : -1, r = Math.random, v = k * (26 + r() * 34); bits.push({ x: T.x - Math.sin(T.a) * e * 9 * k, y: T.y + Math.cos(T.a) * e * 9 * k, z: -4 * k, vx: -Math.sin(T.a) * e * v + Math.cos(T.a) * v * .5, vy: Math.cos(T.a) * e * v + Math.sin(T.a) * v * .5, vz: -k * (45 + r() * 55), r: k * (1.0 + r() * 1.7) }); } puffed = job.puff; }
      for(const b of bits){ b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz += k * 260 * dt; st.put(m("dot"), M.at(b.x, b.y, b.z, b.r), WHITE, { gloss: .1, glow: .1 }); } bits = bits.filter(b => b.z < 0);
      for(const el of world.querySelectorAll(".poof")){ if(!seenAt.has(el)) seenAt.set(el, st.t); const a = (st.t - seenAt.get(el)) / .7, x = parseFloat(el.style.left), y = parseFloat(el.style.top); if(a < 1) for(let i = 0; i < 11; i++){ const r = dice(i + 7), w = i / 11 * 6.283, d = S * (.05 + r() * .06) * a; st.put(m("dot"), M.at(x + Math.cos(w) * d, y + Math.sin(w) * d, -S * .22 * a * (1 - a) - 2, S * .011 * (1 - a * .6)), WHITE, { gloss: .1, glow: .1 }); } }

      /* the arrows he follows, painted on the snow */
      for(const [x, y, a, f] of game.arrows()) st.put(m("arrow"), chain(M.at(x, y, -1.6 * k), M.rz(a), M.at(0, 0, 0, k * 5.2 * f, k * 5.2 * f, k * 3)), rgb("#ff8a14"), { gloss: .4, glow: .25 });

      /* and it is still snowing a little */
      if(!st.calm) for(let i = 0; i < 34; i++){ const r = dice(i + 3), x = r() * W * 1.1 - W * .05, y = ((r() + st.t * (.035 + r() * .03)) % 1) * H * 1.1 - H * .05; st.puff(x + Math.sin(st.t * .8 + i) * 12, y, -S * (.25 + r() * .3), S * (.004 + r() * .005), [1, 1, 1], .9, 2); }
    }
  };
}
