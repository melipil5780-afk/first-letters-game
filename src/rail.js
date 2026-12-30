/* The train, for real: a painted engine on a real track, with the country going past.
 *
 * It reads the page and nothing else: where the wagons are, who is standing in the
 * grass, whether it is night. See stage.js for how. `ride` is the only thing the
 * game tells it: how fast the country is going by.
 */
import { M, chain, shape, rgb, mix, dice, clamp, hsl } from "./stage.js";
import { diggings } from "./tunnel.js";

/* the same five places as style.css, with some weather */
const DAY = { sunC: [1.12, 1.02, .84], skyC: [.47, .57, .68], gndC: [.33, .36, .24] };
const PLACE = {
  meadow:  { sky: ["#6fc0ea", "#c4e8f7", "#eaf6f3"], hill: ["#8fcb74", "#74b968"], ground: ["#78bb5e", "#559f47"], tree: ["#4f9f45", "#6fbb52"], bloom: ["#ffffff", "#ffb3cd", "#ffe07a"], ...DAY },
  seaside: { sky: ["#5cc0ec", "#bdeaf6", "#e4f7f7"], hill: ["#8cc79a", "#7dbb9a"], ground: ["#f0d596", "#e3c07a"], tree: ["#ef6f55", "#f6c94f"], bloom: ["#fff6e6", "#f2a07b", "#ffd1c2"], sunC: [1.12, 1.02, .82], skyC: [.50, .60, .68], gndC: [.42, .37, .26], sea: 1 },
  autumn:  { sky: ["#8fc7e2", "#f6e6c6", "#fdf0d8"], hill: ["#dcaf5c", "#cf9548"], ground: ["#cdb258", "#ad923f"], tree: ["#e0662e", "#f0a030"], bloom: ["#ffe9b0", "#e07a3a", "#fff3d2"], sunC: [1.18, .96, .68], skyC: [.48, .52, .58], gndC: [.38, .32, .20] },
  night:   { sky: ["#22377c", "#5470bd", "#8fa3dc"], hill: ["#4a6ea6", "#40629a"], ground: ["#3f8574", "#2f6a60"], tree: ["#2f6d64", "#3a7f70"], bloom: ["#cfe4ff", "#c9b8f2", "#ffffff"], sunC: [.62, .72, 1.0], skyC: [.46, .52, .80], gndC: [.22, .28, .36], night: 1 },
  snow:    { sky: ["#93c6e6", "#dcedf7", "#f4f9fc"], hill: ["#e4f0f8", "#d3e4f0"], ground: ["#e9f2f9", "#cfdfec"], tree: ["#4f9583", "#5fa592"], bloom: ["#c6def0", "#d8e8f5", "#ffffff"], sunC: [.86, .82, .74], skyC: [.48, .57, .70], gndC: [.52, .57, .64], snow: 1 }
};
const DARK = rgb("#3b352e"), BRASS = rgb("#f3cd62"), WOOD = rgb("#8a6440"), STONE = rgb("#c3b8a4"), WHITE = [.97, .97, .96], IRON = rgb("#8b8f96");

/* ---------- the parts ---------- */
const H2 = Math.PI / 2;
const lumpy = (seed, k = .16) => p => { const n = Math.sin(p[0] * 3.1 + seed) * Math.sin(p[1] * 3.7 + seed * 2) * Math.sin(p[2] * 3.3 + seed * 3) + .5 * Math.sin(p[0] * 6.3 + seed * 5) * Math.sin(p[1] * 5.9 + p[2] * 6.1); return p.map(v => v * (1 + n * k)); };
export const MAKE = {
  ball: () => shape.ball(12), dot: () => shape.ball(4), lump: () => shape.ball(10, lumpy(1)), cloud: () => shape.ball(9, lumpy(4, .08)),
  block: () => shape.box(1, 1, 1, .08, 1, false), soft: () => shape.box(1, 1, 1, .26, 1, false),
  trunk: () => shape.spin([[.62, 0], [.40, -.16], [.33, -.6], [.27, -1]], 10),
  cone: () => shape.spin([[0, 0], [.92, 0], [1, -.05], [.55, -.52], [.06, -.98], [0, -1]], 16, .5),
  tyre: () => shape.spin([[.68, -.16], [.95, -.16], [1, -.11], [1, .11], [.95, .16], [.68, .16], [.68, -.16]], 32, .7),
  disc: () => shape.spin([[0, -.10], [.2, -.10], [.26, -.05], [.70, -.07], [.70, .07], [0, .07]], 28, .8),
  hub: () => shape.spin([[0, -.20], [.10, -.19], [.15, -.14], [.15, 0], [0, 0]], 16, .5),
  cabin: () => shape.box(50, 66, 48, 6), roof: () => shape.box(62, 11, 60, 5), sole: () => shape.box(106, 11, 44, 4), pane: () => shape.box(1, 1, 1, .16),
  /* lying along x once it is turned: the front is the +y end */
  boiler: () => shape.spin([[0, -34], [24.5, -34], [25, -33], [25, 25], [23.5, 30], [19, 33], [0, 34]], 36, .55),
  band: () => shape.spin([[25, -2.5], [26.2, -2], [26.2, 2], [25, 2.5]], 36, .5),
  chimney: () => shape.spin([[0, 0], [8.5, 0], [7.4, -4], [7.6, -14], [11, -24], [0, -24]], 24, .6),
  lip: () => shape.spin([[0, 1], [11, 1], [13.6, -.6], [13.6, -3.6], [11.5, -5], [8, -5], [7, -2], [0, -2]], 24, .5),
  dome: () => shape.spin([[8.4, 0], [7.4, -2.5], [7.2, -6], [5.4, -10], [2.4, -12], [0, -12.4]], 20, .3),
  lamp: () => shape.spin([[0, 0], [5.8, 0], [7.8, 5], [8.2, 9], [7, 9.6], [0, 9.6]], 20, .5),
  plough: () => shape.raw(wedge()),
  tub: () => shape.box(80, 41, 46, 4.5, 1.15), brim: () => shape.box(98, 7, 52, 3.2), well: () => shape.box(84, 1.4, 38, .6),
  daisy: () => shape.join([0, 1, 2, 3, 4, 5].map(i => [shape.ball(3), chain(M.ry(i * 1.0472), M.at(.60, 0, 0, .46, .13, .30))])),
  tuft: () => shape.join([[0, -.25], [.9, .3], [2.2, -.42], [3.6, .22], [4.9, .38]].map(([a, k]) => [shape.spin([[.09, 0], [.06, -.5], [0, -1]], 4, -1), chain(M.ry(a), M.at(.16, 0, 0), M.rz(k), M.at(0, 0, 0, 1, .7 + Math.abs(k), 1))])),
  gable: () => shape.raw([[[-1, 0, -1], [1, 0, -1], [0, -1, -1]], [[1, 0, 1], [-1, 0, 1], [0, -1, 1]], [[-1, 0, 1], [-1, 0, -1], [0, -1, -1]], [[-1, 0, 1], [0, -1, -1], [0, -1, 1]], [[1, 0, -1], [1, 0, 1], [0, -1, 1]], [[1, 0, -1], [0, -1, 1], [0, -1, -1]]]),
  shade: () => shape.spin([[.03, -.42], [.42, -.36], [.80, -.18], [1, .06], [.96, .06], [.78, -.12], [0, -.34]], 8, .9),
  sail: () => shape.raw([[[0, 0, 0], [1, 0, 0], [0, -1.5, 0]], [[1, 0, 0], [0, 0, 0], [0, -1.5, 0]]]),
  hull: () => shape.ball(8, p => [p[0] * (1 + Math.max(0, -p[1]) * .15), p[1] < -.1 ? -.1 : p[1] * .8, p[2] * .5]),
  egg: () => shape.ball(12, p => [p[0] * (1 - p[1] * .14), p[1] * 1.18, p[2] * (1 - p[1] * .14)]),
  string: () => shape.tube([0, 1, 2, 3, 4, 5, 6].map(i => [Math.sin(i * 1.1) * .12, i / 6, 0]), .022, 6),
  bell: () => shape.spin([[0, -1], [.22, -.98], [.46, -.80], [.56, -.42], [.66, -.18], [1, .02], [1, .08], [.90, .08], [0, -.10]], 24, .5),
  pennant: () => shape.slab([[0, -.5], [1, 0], [0, .5]], .06, .02), sheet: () => shape.slab([[0, -1], [.72, 0], [0, 1.15], [-.72, 0]], .05, .02),
  /* a house front: a wall that goes up to a point, and one side of the roof */
  front: () => shape.slab([[-.41, 0], [-.41, -.68], [0, -1.33], [.41, -.68], [.41, 0]], .56, .02), slope: () => shape.box(1, 1, 1, .14, 1, false),
  arch: () => shape.slab([[-.17, 0], [-.17, -.36], ...[1, 2, 3, 4, 5, 6, 7].map(i => { const a = Math.PI * (1 - i / 8); return [Math.cos(a) * .17, -.36 - Math.sin(a) * .17]; }), [.17, -.36], [.17, 0]], .05, .012),
  plate: () => shape.spin([[0, -.09], [.88, -.09], [1, -.05], [1, .05], [0, .05]], 36, .5),
  duck: () => shape.ball(10, p => { const t = Math.max(0, -p[0]) ** 2; return [p[0] * 1.25, p[1] * .56 - t * .22, p[2] * .52 * (1 - t * .5)]; }), wing: () => shape.ball(7, p => [p[0] * (1 - Math.max(0, -p[2]) * .4), p[1] * .10, p[2]]),
  ground: () => { const g = []; const X = [-1, 1], Z = [0, 1]; for(const t of [[[X[0], 0, Z[0]], [X[1], 0, Z[0]], [X[1], 0, Z[1]]], [[X[0], 0, Z[0]], [X[1], 0, Z[1]], [X[0], 0, Z[1]]]]) for(const p of t) g.push(...p, 0, -1, 0); return g; }
};
/* the pointed thing on the front of the engine */
function wedge(){
  const a = [[0, 0, -20], [0, 0, 20], [0, 17, 20], [0, 17, -20]], tip = [[7, 0, -5], [7, 0, 5], [16, 17, 5], [16, 17, -5]], out = [];
  const q = (p, r, s, t) => out.push([p, r, s], [p, s, t]);
  q(a[0], tip[0], tip[3], a[3]); q(tip[0], tip[1], tip[2], tip[3]); q(tip[1], a[1], a[2], tip[2]); q(a[1], tip[1], tip[0], a[0]);
  return out.map(([p, r, s]) => [p, s, r]);
}
export function railway(world, ride){
  let st, u = 100, kr = 3, zr = 0, G = 0, roll = 0, things = [], made = "", foot = 0, tall = 0, seenAt = new WeakMap();
  const m = n => st.mesh("rail-" + n, MAKE[n]);
  const wrap = (x, p) => { x = x % p; return (x < 0 ? x + p : x) - p / 2; };

  /* ---------- what stands beside the line ---------- */
  const REACH = { parasol: .80, castle: .42, bale: .75, bush: .70, house: .45, snowman: .36, tree: .55, fir: .48 };      /* how far each one comes towards him, for its size */
  function plant(place){
    const r = dice(77 + Object.keys(PLACE).indexOf(place) * 31), c = PLACE[place], q = u * kr, F = st.F; things = [];
    /* however wide it is, all of it stays behind the train: a big umbrella on a tall phone used to poke through the letters */
    const add = (what, z, size, more = {}) => { if(REACH[what]) z = Math.max(z, zr + q * .52 + size * REACH[what]); const wide = st.W * st.k(z) * 1.05 + size * 5; things.push({ what, z, size, wide, at: r(), r: r(), n: r(), ...more }); };
    const spread = (n, what, near, far, size, more = () => ({})) => { for(let i = 0; i < n; i++){ add(what, zr + F * (near + (far - near) * r()), q * size * (.8 + r() * .45), more(i)); things[things.length - 1].at = (i + r() * .7) / n; } };
    const sea = c.sea;
    if(!sea){ spread(5, "hill", 4.6, 6.4, 5.2, i => ({ col: c.hill[0] })); spread(5, "hill", 2.8, 3.8, 3.1, () => ({ col: c.hill[1] })); }
    else { spread(3, "hill", 9, 10, 4.6, () => ({ col: c.hill[0] })); spread(4, "boat", 2.3, 5, .8); }
    if(c.snow){ spread(11, "fir", .9, 2.8, st.W > st.H ? 1.2 : 1.45); spread(1, "snowman", .62, .62, .95); }
    else if(sea){ spread(4, "parasol", .5, .66, 1.05, i => ({ col: c.tree[i % 2] })); spread(2, "castle", .5, .6, .6); }
    else spread(place === "autumn" ? 11 : 9, "tree", 1.05, 2.7, st.W > st.H ? 1.15 : 1.4, i => ({ col: c.tree[i % 2] }));
    if(!sea){ spread(1, "house", .82, .86, 1.2); spread(place === "autumn" ? 2 : 0, "bale", .55, .7, .62); }
    if(!sea && !c.snow) spread(6, "bush", .5, .8, .5, i => ({ col: c.tree[(i + 1) % 2] }));
    if(place === "meadow" || place === "autumn") add("fence", zr + F * .40, q * .42);
    /* and none of it grows through anything else: trees stand behind the house, bushes behind the fence */
    const home = things.find(t => t.what === "house"), rail = things.find(t => t.what === "fence");
    for(const t of things){
      const z = home && (t.what === "tree" || t.what === "fir") ? home.z + home.size * .34 + t.size * .56 : rail && t.what === "bush" ? rail.z + t.size * .72 : 0;
      if(z > t.z){ t.z = z; t.wide = st.W * st.k(z) * 1.05 + t.size * 5; }
    }
    /* small things in the grass, never where they could stand in front of a letter */
    const low = (n, what, size) => { for(let i = 0; i < n; i++){ let y; do y = st.H * (.56 + r() * .43); while(y > foot - tall * (what === "tuft" && r() < .4 ? .1 : .92) && y < foot + st.H * (what === "bloom" && !c.sea ? .10 : .065)); add(what, F * ((G - st.cy) / (y - st.cy) - 1), q * size * (.7 + r() * .5), { col: c.bloom[i % 3], at: (i + r()) / n }); } };
    low(c.sea ? 10 : 17, "bloom", .085); if(!c.snow && !sea) low(60, "tuft", .14);
    made = place + st.W + "x" + st.H + "/" + Math.round(foot);
  }

  const DRAW = {
    hill(o, x, P){ st.put(m("ball"), M.at(x, G + o.size * .16, o.z, o.size * 1.25, o.size * (.42 + o.r * .20), o.size * .7), rgb(o.col), { gloss: .02, cast: false }); },
    tree(o, x){
      const s = o.size, c = rgb(o.col), b = mix(c, [1, 1, .5], .10 * o.r); st.put(m("trunk"), M.at(x, G, o.z, s * .16, s * .62, s * .16), WOOD, { gloss: .04 });
      st.put(m("lump"), chain(M.at(x, G - s * .92, o.z), M.ry(o.n * 6), M.at(0, 0, 0, s * .44, s * .42, s * .44)), b, { kind: 5, gloss: .05 });
      st.put(m("lump"), chain(M.at(x - s * .26, G - s * .72, o.z - s * .08), M.ry(o.r * 6), M.at(0, 0, 0, s * .29)), c, { kind: 5, gloss: .05 });
      st.put(m("lump"), chain(M.at(x + s * .27, G - s * .76, o.z), M.ry(o.r * 9), M.at(0, 0, 0, s * .30)), c, { kind: 5, gloss: .05 });
    },
    bush(o, x){ const s = o.size, c = rgb(o.col); for(const [a, b, k] of [[-.55, .30, .52], [.05, .42, .66], [.62, .28, .48]]) st.put(m("lump"), M.at(x + a * s, G - b * s, o.z, k * s), c, { kind: 5, gloss: .05 }); },
    fir(o, x){
      const s = o.size, c = rgb(o.n > .5 ? "#4f9583" : "#5fa592"); st.put(m("trunk"), M.at(x, G, o.z, s * .13, s * .4, s * .13), WOOD, { gloss: .04 });
      for(const [y, w, h] of [[.22, .46, .56], [.52, .37, .50], [.82, .26, .46]]){ st.put(m("cone"), M.at(x, G - y * s, o.z, w * s, h * s, w * s), c, { gloss: .05 }); st.put(m("cone"), M.at(x, G - (y + h * .36) * s, o.z, w * s * .70, h * s * .68, w * s * .70), WHITE, { gloss: .1 }); }
    },
    snowman(o, x){
      const s = o.size; for(const [y, k] of [[.27, .33], [.70, .24], [1.02, .17]]) st.put(m("ball"), M.at(x, G - y * s, o.z, k * s), WHITE, { gloss: .12 });
      for(const e of [-1, 1]) st.put(m("dot"), M.at(x + e * .06 * s, G - 1.06 * s, o.z - .155 * s, .022 * s), DARK, { gloss: .5 });
      st.put(m("cone"), chain(M.at(x, G - 1.0 * s, o.z - .15 * s), M.rx(-H2 * .9), M.at(0, 0, 0, .034 * s, .16 * s, .034 * s)), rgb("#f0862b"));
      st.put(m("tyre"), M.at(x, G - .87 * s, o.z, .20 * s, .32 * s, .20 * s), rgb("#dd5347")); for(const y of [.62, .74]) st.put(m("dot"), M.at(x, G - y * s, o.z - .238 * s, .024 * s), DARK);
      st.put(m("tyre"), M.at(x, G - 1.14 * s, o.z, .20 * s, .10 * s, .20 * s), rgb("#3d7fa8")); st.put(m("ball"), M.at(x, G - 1.17 * s, o.z, .15 * s, .13 * s, .15 * s), rgb("#3d7fa8")); st.put(m("dot"), M.at(x, G - 1.32 * s, o.z, .045 * s), WHITE);
    },
    house(o, x, P){
      const s = o.size, wall = rgb(P.night ? "#d8c9b4" : "#fbf0dc"), roof = P.snow ? WHITE : rgb("#c9573f"), pane = P.night || P.snow ? rgb("#ffd873") : rgb("#9fd3ea"), lit = P.night ? 1 : P.snow ? .6 : 0;
      st.put(m("block"), M.at(x, G - s * .30, o.z, s * .95, s * .62, s * .6), wall, { gloss: .03 });
      st.put(m("gable"), chain(M.at(x, G - s * .60, o.z), M.ry(H2), M.at(0, 0, 0, s * .40, s * .40, s * .56)), roof, { gloss: .05 });
      st.put(m("block"), M.at(x + s * .27, G - s * .90, o.z + s * .05, s * .13, s * .34, s * .13), rgb("#b98a6a"));
      st.put(m("block"), M.at(x, G - s * .19, o.z - s * .30, s * .19, s * .38, s * .05), rgb("#3d7fa8"), { gloss: .3 });
      for(const e of [-.29, .29]){ st.put(m("block"), M.at(x + e * s, G - s * .34, o.z - s * .295, s * .22, s * .22, s * .04), WHITE); st.put(m("block"), M.at(x + e * s, G - s * .34, o.z - s * .312, s * .165, s * .165, s * .03), pane, { gloss: .6, glow: lit }); }
      if(st.dt) for(let i = 0; i < 3; i++){ const a = (st.t * .22 + i / 3) % 1; st.puff(x + s * (.27 + a * .22), G - s * (1.08 + a * .62), o.z, s * (.05 + a * .10), [1, 1, 1], .55 * (1 - a)); }
    },
    bale(o, x){ const s = o.size; st.put(m("disc"), chain(M.at(x, G - s * .40, o.z), M.ry(.5), M.rx(H2), M.at(0, 0, 0, s * .57, s * 3.4, s * .57)), rgb("#e6bf5a"), { kind: 5, gloss: .02 }); },
    parasol(o, x){
      const s = o.size, t = chain(M.at(x, G, o.z), M.rz((o.r - .5) * .28)); st.put(m("block"), chain(t, M.at(0, -s * .55, 0, s * .045, s * 1.1, s * .045)), WHITE);
      st.put(m("shade"), chain(t, M.at(0, -s * 1.0, 0, s * .62, s * .62, s * .62)), rgb(o.col), { gloss: .1 }); st.put(m("dot"), chain(t, M.at(0, -s * 1.27, 0, s * .045)), WHITE);
      st.put(m("ball"), M.at(x + s * .6, G - s * .15, o.z - s * .2, s * .15), rgb(o.r > .5 ? "#3d9fd0" : "#ffffff"), { gloss: .6 }); st.put(m("tyre"), chain(M.at(x + s * .6, G - s * .15, o.z - s * .2), M.rz(.6), M.at(0, 0, 0, s * .153, s * .2, s * .153)), rgb("#ef6f55"), { gloss: .5 });
    },
    castle(o, x){ const s = o.size, c = rgb("#e8bd74"); st.put(m("soft"), M.at(x, G - s * .16, o.z, s * 1.1, s * .36, s * .7), c, { gloss: .02 }); for(const [a, h] of [[-.44, .5], [.44, .5], [0, .78]]){ st.put(m("trunk"), M.at(x + a * s, G, o.z, s * .34, s * h, s * .34), c, { gloss: .02 }); st.put(m("cone"), M.at(x + a * s, G - s * (h - .02), o.z, s * .15, s * .24, s * .15), c, { gloss: .02 }); } st.put(m("block"), M.at(x, G - s * 1.12, o.z, s * .02, s * .3, s * .02), WHITE); st.put(m("sail"), M.at(x, G - s * 1.14, o.z, s * .2, s * .09, 1), rgb("#dd5347"), { glow: .3 }); },
    boat(o, x){ const s = o.size * 1.5, y = G + Math.sin(st.t * 1.2 + o.n * 9) * s * .02; st.put(m("hull"), M.at(x, y - s * .02, o.z, s * .42, s * .34, s * .3), rgb(o.r > .5 ? "#dd5347" : "#3d7fa8"), { gloss: .3, cast: false }); st.put(m("block"), M.at(x, y - s * .5, o.z, s * .025, s, s * .025), WOOD, { cast: false }); st.put(m("sail"), M.at(x + s * .03, y - s * .16, o.z, s * .40, s * .54, 1), WHITE, { glow: .45, cast: false }); st.put(m("sail"), M.at(x - s * .03, y - s * .16, o.z, -s * .30, s * .44, 1), rgb("#ffe3a0"), { glow: .45, cast: false }); },
    bloom(o, x, P){
      const s = o.size; if(P.sea){ st.put(m("dot"), M.at(x, G - s * .1, o.z, s * .5, s * .26, s * .4), rgb(o.col), { gloss: .2 }); return; }
      if(P.snow){ st.put(m("lump"), M.at(x, G + s * .3, o.z, s * 2.4, s * .9, s * 1.6), WHITE, { gloss: .08 }); return; }
      st.put(m("daisy"), chain(M.at(x, G - s * .8, o.z), M.rx(.75), M.ry(o.n * 6), M.at(0, 0, 0, s)), rgb(o.col), { gloss: .05, cast: false }); st.put(m("dot"), M.at(x, G - s * .88, o.z - s * .08, s * .30), BRASS, { gloss: .1, cast: false });
    },
    tuft(o, x, P){ st.put(m("tuft"), chain(M.at(x, G, o.z), M.ry(o.n * 6), M.at(0, 0, 0, o.size)), mix(rgb(P.ground[1]), rgb(P.ground[0]), o.r), { gloss: 0, cast: false }); },
    fence(o){ const s = o.size, n = Math.ceil(st.W * st.k(o.z) / s) + 4, off = roll % s; for(let i = -2; i < n; i++) st.put(m("soft"), M.at(st.wx(0, o.z) + i * s - off, G - s * .42, o.z, s * .15, s * .9, s * .09), WHITE, { gloss: .05 }); for(const y of [.28, .60]) st.put(m("block"), M.at(st.cx, G - s * y, o.z + s * .06, st.W * st.k(o.z) * 1.3, s * .11, s * .05), WHITE, { gloss: .05 }); }
  };

  /* ---------- the train ---------- */
  function wheel(x, y, z, r, turn, cross = true){
    const a = chain(M.at(x, y, z), M.rz(turn)), t = chain(a, M.rx(H2), M.at(0, 0, 0, r));
    st.put(m("tyre"), t, DARK, { gloss: .35 }); st.put(m("disc"), t, BRASS, { gloss: .4 }); st.put(m("hub"), t, DARK, { gloss: .5 });
    if(cross) for(const q of [0, H2]) st.put(m("block"), chain(a, M.rz(q), M.at(0, 0, -r * .07, r * 1.36, r * .11, r * .07)), DARK, { gloss: .3 });
  }
  const paint = el => { const f = el._paint || (el._paint = [...el.querySelectorAll("[fill^='#']")].map(e => e.getAttribute("fill")).find(c => !["#3b352e", "#fff", "#f6d87a"].includes(c)) || "#dd5347"); return rgb(f); };

  function wagon(el, turn){
    const r = st.rect(el); if(r.x > st.W * 1.3 || r.x + r.w < -st.W * .4) return;
    const sx = r.w / 100 * kr, sy = r.h / 62 * kr, X = st.wx(r.x, zr), Y = st.wy(r.y, zr), D = 46 * sx / 2, want = el.classList.contains("wanted"), c = want ? mix(paint(el), [1, .88, .30], .06) : paint(el), p = (x, y, z = 0) => M.at(X + x * sx, Y + y * sy, zr + D + z * sx, sx, sy, sx);
    const lit = want ? .30 + .16 * Math.sin(st.t * 5) : 0;      /* the light is round it and on its rim. The wagon itself keeps its colour, or its white letter can't be read just when he needs it */
    if(want) for(const [x, q] of [[22, 46], [50, 56], [78, 46]]) st.puff(X + x * sx, Y + 14 * sy, zr + D * 2.2, q * sx, [1, .93, .45], .85, 3);
    st.put(m("block"), M.at(X + 50 * sx, Y + 40 * sy, zr + D, 116 * sx, 6 * sy, 16 * sx), DARK, { gloss: .2 });
    st.put(m("tub"), p(50, 23), c, { gloss: .55, glow: lit * .2 });
    st.put(m("brim"), p(50, 4), want ? mix(c, [1, .86, .25], .75 + .25 * Math.sin(st.t * 5)) : mix(c, [1, 1, 1], .34), { gloss: .5, glow: lit });
    st.put(m("well"), p(50, .5), mix(c, [0, 0, 0], .62), { gloss: 0 });
    for(const x of [26, 74]) for(const z of [-22, 22]) wheel(X + x * sx, Y + 49 * sy, zr + D + z * sx, 12 * sx, turn / (12 * sx));
    const ch = el.getAttribute("aria-label").slice(-1), unit = .42 * sx;
    st.stamp(ch, X + 50 * sx, Y + 25.5 * sy, zr - 1.2 * sx, unit, WHITE, 6);
    if(want) for(let i = 0; i < 7; i++){ const a = st.t * 1.1 + i * .9; st.puff(X + (50 + Math.cos(a) * 58) * sx, Y + (18 + Math.sin(a * 1.3) * 34) * sy, zr - 4 * sx, (8 + 4 * Math.sin(st.t * 4 + i)) * sx, [1, .97, .7], 1, 3); }
    const f = el.querySelector(".seat .friend"); if(f) st.friend(f, zr + D);
  }

  function engine(el, turn, P){
    const r = st.rect(el); if(r.x > st.W * 1.3 || r.x + r.w < -st.W * .3) return;
    const s = r.w / 120 * kr, sy = r.h / 120 * kr, X = st.wx(r.x, zr), Y = st.wy(r.y, zr), D = 24 * s, c = paint(el), mid = zr + D;
    const at = (x, y, z = 0, k = 1) => M.at(X + x * s, Y + y * sy, mid + z * s, s * k, sy * k, s * k), lying = (x, y) => chain(at(x, y), M.rz(-H2));
    st.put(m("sole"), at(57, 86), DARK, { gloss: .3 });
    st.put(m("boiler"), lying(74, 59), c, { gloss: .6 });
    for(const x of [60, 84]) st.put(m("band"), lying(x, 59), BRASS, { gloss: .7 });
    st.put(m("disc"), chain(at(107.5, 59), M.rz(-H2), M.rx(Math.PI), M.at(0, 0, 0, 29, 24, 29)), DARK, { gloss: .35 });
    st.put(m("cabin"), at(31, 50), c, { gloss: .55 }); st.put(m("roof"), at(31, 13), DARK, { gloss: .35 });
    for(const z of [-24.2, 24.2]){ st.put(m("pane"), chain(at(31, 41, z), M.at(0, 0, 0, 33, 30, 3)), mix(c, [1, 1, 1], .30), { gloss: .4 }); st.put(m("pane"), chain(at(31, 41, z + Math.sign(z) * .8), M.at(0, 0, 0, 27, 24, 3)), rgb(P.night ? "#ffe08a" : "#cfeaf7"), { gloss: .9, glow: P.night ? .9 : .22 }); }
    st.put(m("chimney"), at(87, 37), DARK, { gloss: .35 }); st.put(m("lip"), at(87, 12), BRASS, { gloss: .7 }); st.put(m("dome"), at(66, 36), BRASS, { gloss: .8 });
    st.put(m("lamp"), chain(at(98, 33), M.rz(-H2)), BRASS, { gloss: .6 }); st.put(m("ball"), at(107, 33, 0, 6.4), rgb("#fff3bf"), { glow: .9, gloss: .4 });
    st.put(m("plough"), at(105, 85), DARK, { gloss: .3 });
    /* something on it that was not there last time (change.js). All of it over the cab: a flag blowing back over the wagons would be in front of a letter */
    const extra = world.dataset.engine | 0, blow = st.calm ? 0 : Math.sin(st.t * 5);
    if(extra === 1){ st.put(m("block"), chain(at(48, -9), M.at(0, 0, 0, 2.6, 40, 2.6)), BRASS, { gloss: .7 }); st.put(m("pennant"), chain(at(47, -18), M.ry(Math.PI + blow * .22), M.rz(.04 + blow * .05), M.at(0, 0, 0, 40, 24, 24)), rgb("#ffcf33"), { gloss: .2 }); st.put(m("ball"), at(48, -30, 0, 3.6), BRASS, { gloss: .8 }); }
    if(extra === 2) for(let i = 0; i < 5; i++){ const f = chain(at(5 + i * 13, 11 + (i % 2) * 3, -31), M.rx(H2), M.ry(i)); st.put(m("daisy"), chain(f, M.at(0, 0, 0, 8.4)), rgb(["#ff8fb3", "#ffe07a", "#ffffff"][i % 3]), { gloss: .1 }); st.put(m("ball"), at(5 + i * 13, 11 + (i % 2) * 3, -33, 2.9), i % 3 === 1 ? rgb("#ef7f3a") : BRASS, { gloss: .3 }); }
    if(extra === 3){ for(const x of [14, 48]) st.put(m("block"), chain(at(x, -4), M.at(0, 0, 0, 3, 26, 3)), DARK, { gloss: .4 }); st.put(m("block"), chain(at(31, -17), M.at(0, 0, 0, 38, 3.4, 4)), DARK, { gloss: .4 }); const b = chain(at(31, -15), M.rz(st.calm ? 0 : Math.sin(st.t * (ride.rate() > .1 ? 7 : 1.6)) * (ride.rate() > .1 ? .34 : .08))); st.put(m("bell"), chain(b, M.at(0, 20, 0, 13, 19, 13)), rgb("#ffc62e"), { gloss: .95 }); st.put(m("ball"), chain(b, M.at(0, 21, 0, 3.6)), DARK, { gloss: .6 }); }
    if(P.night) st.puff(X + 118 * s, Y + 33 * sy, mid, 46 * s, [1, .9, .55], .5, 3);
    const R1 = 18 * s, R2 = 15 * s, zf = mid - 25 * s, a1 = turn / R1;
    for(const z of [zf, mid + 25 * s]){ wheel(X + 30 * s, Y + 100 * sy, z, R1, a1); wheel(X + 82 * s, Y + 103 * sy, z, R2, turn / R2); }
    /* the rod that goes round with the wheels */
    const rx = Math.cos(a1) * 8 * s, ry = Math.sin(a1) * 8 * s;
    st.put(m("soft"), chain(M.at(X + 56 * s + rx, Y + 101.5 * sy + ry, zf - 5 * s), M.rz(.058), M.at(0, 0, 0, 60 * s, 5 * s, 3 * s)), IRON, { gloss: .8 });
  }

  function track(){
    const s = u * kr, d = 23 / 100 * s, y = G, off = roll % (s * .30), z = zr + d; const wide = st.W * st.k(z) * 1.3;
    for(let x = st.cx - wide / 2; x < st.cx + wide / 2; x += s * .30) st.put(m("block"), M.at(x - off, y - s * .008, z, s * .13, s * .05, s * .74), WOOD, { kind: 3, a: 1, b: 1.2, gloss: .04 });
    for(const e of [-1, 1]) st.put(m("block"), M.at(st.cx, y - s * .043, z + e * d, wide * 1.6, s * .036, s * .035), IRON, { gloss: .75 });
  }

  /* ---------- the hill they go into, and the inside of it: see tunnel.js ---------- */
  const dig = diggings(); let veil = 0, inside = false;
  function tunnel(el, P){
    const r = st.rect(el), q = u * kr;
    dig.hill(st, st.cx + (r.cx - st.cx) * ride.fast() * kr, G, zr + .23 * q, q, st.W * .5 / u + .56, P, m);
  }
  /* The picture goes dark, and when it comes back they are somewhere else. */
  function curtain(dt){
    const want = world.classList.contains("inside"); if(want !== inside){ veil += dt * 5; if(veil >= 1 || !dt){ veil = 1; inside = want; } } else veil = Math.max(0, veil - dt * 4.2);
    const o = veil > 0 ? (1 - veil).toFixed(3) : ""; if(st.canvas.style.opacity !== o) { st.canvas.style.opacity = o; world.classList.toggle("dim", !!o); }
  }

  const age = el => { if(!seenAt.has(el)) seenAt.set(el, { t: st.t, roll }); return seenAt.get(el); };
  function riders(P){
    const train = world.querySelector(".train");
    if(train){
      const t = st.rect(train), turn = roll + t.x * kr;
      for(const el of train.children) el.classList.contains("engine") ? engine(el, turn, P) : wagon(el, turn);
      /* what she has just said it is for, over its head */
      for(const p of world.querySelectorAll(".treat .pic")){ const r = st.rect(p), im = p.querySelector("svg"), d = im ? st.drawing("w" + p.innerHTML.length + p.textContent, im.innerHTML, "-30 -24 160 140") : st.emoji(p.textContent); if(r.w > 2) st.picture(d, st.wx(r.cx, 0), st.wy(r.cy, 0), 0, r.w / 100, true, 1, true); }
    }
  }
  /* the steam: white, pink, blue, or every colour in turn */
  const STEAM = [["#ffffff"], ["#ffb9d2"], ["#a5d6ff"], ["#ffb3b3", "#ffd9a0", "#fff2a0", "#bdeeb4", "#aedcff", "#d8c2ff"]]; let blown = 0;
  function puffs(){
    for(const el of world.querySelectorAll(".puff")){ const was = age(el); if(!was.c){ const s = STEAM[world.dataset.smoke | 0]; was.c = rgb(s[blown++ % s.length]); }
      const r = st.rect(el), g = clamp((st.t - age(el).t) / 1.3, 0, 1), z = zr + 24 / 100 * u * kr, k = r.w / 2 * kr * 1.35, x = st.wx(r.cx, z) - g * u * kr * .5, y = st.wy(r.cy, z), a = .9 * Math.min(1, (1 - g) * 1.4);
      for(const [p, q, j] of [[0, 0, 1], [.55, .25, .7], [-.5, .3, .74], [.1, -.5, .66]]) st.puff(x + p * k, y + q * k, z + j, k * j, age(el).c, a);
    }
  }
  /* somebody else in the sky, a long way behind the train and in no hurry: a hot-air balloon, ducks on their way somewhere, or a kite */
  function sky(P){
    const w = world.dataset.sky | 0; if(!w) return;
    const { W, H } = st, z = zr + st.F * 1.7, k = st.k(z), S = Math.min(W, H) * k, go = st.calm ? .30 : (.20 + st.t * .012) % 1.3 - .15, o = { gloss: .3, glow: P.night ? .25 : .12, cast: false }, put = (n, at, c, more) => st.put(m(n), at, c, { ...o, ...more });
    const at = (x, y) => M.at(st.wx(x * W, z), st.wy(y * H, z), z);
    if(w === 1){
      const t = chain(at(go, .115 + (st.calm ? 0 : Math.sin(st.t * .5) * .008)), M.at(0, 0, 0, S * .070)); put("egg", chain(t, M.at(0, 0, 0, 1, 1.02, 1)), rgb("#ee5a4c"));
      for(const [y, r, h] of [[-.62, .80, .20], [.02, 1.005, .24], [.64, .74, .20]]) put("egg", chain(t, M.at(0, y, 0, r * 1.02, h, r * 1.02)), rgb("#ffd45c"));
      for(const x of [-.26, .26]) put("block", chain(t, M.at(x, 1.44, 0, .035, .62, .035)), DARK); put("soft", chain(t, M.at(0, 1.86, 0, .66, .42, .60)), rgb("#b98149"));
    } else if(w === 2) [[0, 0], [-1, .55], [-1.05, -.55], [-2, 1.05], [-2.1, -1.1]].forEach(([a, b], i) => {
      const t = chain(at(go, .13), M.at(a * S * .085, b * S * .052 + (st.calm ? 0 : Math.sin(st.t * 2 + i) * S * .004), 0, S * .024)), flap = st.calm ? .3 : Math.sin(st.t * 6.5 + i * 1.3) * .75;
      put("duck", t, WHITE); put("ball", chain(t, M.at(1.22, -.42, 0, .42)), rgb("#4f9d6b")); put("ball", chain(t, M.at(1.70, -.34, 0, .30, .11, .20)), rgb("#f2a02b")); put("dot", chain(t, M.at(1.36, -.52, -.36, .07)), DARK);
      for(const e of [-1, 1]) put("wing", chain(t, M.rx(e * flap - .25), M.at(-.05, -.1, e * .95, .48, 1, .95)), rgb("#dfe6ea"));
    });
    else {
      const sway = st.calm ? 0 : Math.sin(st.t * .8), t = chain(at(.20 + sway * .015, .105 + (st.calm ? 0 : Math.sin(st.t * 1.3) * .010)), M.rz(.32 + sway * .10), M.at(0, 0, 0, S * .075));
      put("sheet", t, rgb("#ff7f50")); put("sheet", chain(t, M.at(0, 0, -.05, .55, .55, 1)), rgb("#ffe07a")); put("block", chain(t, M.at(0, .07, -.09, .04, 2.1, .03)), WOOD);
      for(let i = 0; i < 7; i++){ const y = 1.3 + i * .30, x = Math.sin(i * .9 - (st.calm ? 0 : st.t * 2.2)) * .16 * (1 + i * .12); put("dot", chain(t, M.at(x, y, 0, i % 2 ? .06 : .13, i % 2 ? .10 : .07, .05)), i % 2 ? WHITE : rgb(["#5aa9e6", "#7cc06f", "#ff9fbd", "#ffd45c"][i / 2])); }
    }
  }
  /* How near to him something standing at y on the screen is, how much faster it goes by there than the
     line does, and how far the hill has to go before the whole of it is out of sight. */
  const lens = y => { const { clientWidth: W, clientHeight: H } = world, cy = H * .275, G = H * 1.04, w = world.querySelector(".wagon"), u = w && w.offsetWidth || W / 4, k = (G - cy) / (H * .52 - cy + u * .055);
    return { near: ride.fast() * k / ((G - cy) / (y - cy)), clear: (W + u * 1.5) / ride.fast() }; };
  const back = y => st.F * Math.max(.02, (G - st.cy) / (y - st.cy) - 1);

  /* ---------- where they live ---------- */
  function cottage(el, P, i){
    const r = st.rect(el), z = back(Math.min(st.H * 1.02, el.offsetTop + el.offsetHeight)), k = st.k(z), s = r.w * k, x = st.wx(r.cx, z), o = { gloss: .04 }; if(r.x > st.W * 1.15 || r.x + r.w < -st.W * .15) return;
    const home = el.classList.contains("in"), wall = rgb(P.night ? "#d8c9b4" : "#fbf0dc"), roof = P.snow ? WHITE : rgb("#c9573f"), at = (a, b, c = 0) => M.at(x + a * s, G - b * s, z + (.28 + c) * s);
    st.touch(x, G - 3, z + s * .1, s * .56, .34, .5);
    st.put(m("block"), chain(at(.24, 1.12), M.at(0, 0, 0, s * .13, s * .50, s * .13)), rgb("#b98a6a"), o); st.put(m("block"), chain(at(.24, 1.38), M.at(0, 0, 0, s * .17, s * .06, s * .17)), P.snow ? WHITE : rgb("#a2755a"), o);
    st.put(m("front"), chain(at(0, 0), M.at(0, 0, 0, s)), wall, o);
    for(const e of [-1, 1]) st.put(m("slope"), chain(at(e * .235, 1.015, -.02), M.rz(e * 1.008), M.at(0, 0, 0, s * .90, s * .085, s * .72)), roof, { gloss: .1 });
    st.put(m("arch"), chain(at(0, 0, -.30), M.at(0, 0, 0, s)), rgb(home ? "#ffd873" : "#3d7fa8"), { gloss: .3, glow: home ? .5 : 0 });
    const f = z - .06 * s, Y = G - .85 * s;
    st.put(m("plate"), chain(M.at(x, Y, f), M.rx(H2), M.at(0, 0, 0, s * .285)), rgb(home ? "#ffc62e" : "#f0b95a"), { gloss: .6, glow: home ? .5 : .1 });
    st.put(m("plate"), chain(M.at(x, Y, f - .02 * s), M.rx(H2), M.at(0, 0, 0, s * .245)), home ? [1, .96, .80] : [.99, .98, .95], { gloss: .1, glow: home ? .5 : .28 });
    if(home && !st.calm) for(let j = 0; j < 3; j++){ const a = (st.t * .30 + j / 3 + i * .17) % 1; st.puff(x + s * (.24 + a * .16), G - s * (1.45 + a * .34), z + s * .28, s * (.05 + a * .08), [1, 1, 1], .7 * (1 - a)); }      /* somebody is home: there is a fire in the stove */
    const p = el.querySelector(".pic"), im = p && p.querySelector("svg"), q = p && st.rect(im || p); if(!p) return;
    const rise = (r.y + r.h * .38 - (im ? q.cy : q.y)) / r.w, big = im ? q.w / r.w / .37 : 1;
    st.picture(im ? st.drawing("w" + p.innerHTML.length + p.textContent, im.innerHTML, "-30 -24 160 140") : st.emoji(p.textContent), x, Y - rise * s, f - .09 * s, s * .0036 * big, true, 1, "sign");
  }
  const y0 = (el, z) => st.wy(el.offsetTop + el.offsetHeight, z);
  const tint = el => { const h = /hsl\((\d+) (\d+)% (\d+)%/.exec(el.innerHTML); return h ? hsl(+h[1], h[2] / 100, h[3] / 100) : [1, .7, .7]; };

  return {
    lens,
    size(s){ st = s; made = ""; },
    frame(s, dt){
      st = s;
      const P = PLACE[world.dataset.place] || PLACE.meadow, W = st.W, H = st.H, first = world.querySelector(".wagon"), rail = H * .52;
      if(first) u = first.offsetWidth || u;
      st.F = Math.hypot(W, H) * .60; st.cx = W * .5 + Math.sin(st.t * .23) * W * .02 * (st.calm ? 0 : 1); st.cy = H * .275; G = H * 1.04;
      kr = (G - st.cy) / (rail - st.cy + u * .055); zr = (kr - 1) * st.F;
      const wait = world.querySelector(".waiting"); if(wait){ foot = wait.offsetTop + wait.offsetHeight * .97; tall = wait.offsetHeight; }
      if(made !== world.dataset.place + W + "x" + H + "/" + Math.round(foot)) plant(world.dataset.place in PLACE ? world.dataset.place : "meadow");
      roll += ride.rate() * ride.speed() * ride.fast() * kr * dt;

      st.sky = P.sky.map(rgb); st.stars = P.night ? 1 : 0; st.sunC = P.sunC; st.skyC = P.skyC; st.gndC = P.gndC; st.sun = [-.50, -.78, -.38];
      st.fog = [...rgb(P.sky[2]), 1]; st.fogAt = [.16 / st.F, zr + st.F * .6]; st.unit = u * kr * .8; st.soft = 1.3;
      const orb = st.rect(world.querySelector(".sunny")); st.orb = [orb.cx, orb.cy, orb.w * .42, 0]; st.orbC = rgb(P.night ? "#fff3cf" : "#ffe27a");
      st.look = { c: [st.cx, G - u * kr * .5, zr * .72], w: W * kr * .62, h: st.F * 1.7, d: st.F * 5 };
      const D = 23 / 100 * u * kr; st.ground = { a: rgb(P.ground[0]), b: rgb(P.ground[1]), track: [zr + D, D * 2.1, zr + st.F * .95, 0], roll, sea: P.sea || 0 };

      curtain(dt);
      if(inside){ dig.cave(st, G, zr + D, u * kr, roll); track(); riders(P); puffs(); return; }
      st.put(m("ground"), M.at(st.cx, G, -st.F * .6, st.F * 90, 1, st.F * 78), [1, 1, 1], { kind: 1, gloss: .02, cast: false });
      for(const o of things) DRAW[o.what](o, st.cx + wrap(o.at * o.wide - roll, o.wide), P);
      for(const el of world.querySelectorAll(".cloud")){
        const r = st.rect(el), z = zr + st.F * 2.2, k = r.w * st.k(z), x = st.wx(r.cx, z), y = st.wy(r.cy, z), c = P.night ? [.62, .68, .90] : [1, 1, 1];
        for(const [a, b, q] of [[-.36, .06, .20], [-.13, -.10, .28], [.14, -.03, .24], [.36, .08, .17], [.02, .10, .24]]) st.put(m("cloud"), M.at(x + a * k, y + b * k, z + q * k * .3, q * k, q * k * .82, q * k * .8), c, { gloss: 0, glow: .34, cast: false });
      }
      sky(P);
      track();
      riders(P);
      const seat = zr + 23 / 100 * u * kr;
      for(const el of world.querySelectorAll(".waiting")){
        const y = Math.min(H * 1.02, el.offsetTop + el.offsetHeight * .97), z0 = st.F * Math.max(.02, (G - st.cy) / (y - st.cy) - 1);
        const a = el.style.zIndex && el.getAnimations ? el.getAnimations().find(a => a.effect && a.effect.getComputedTiming().duration === 720) : null, p = a ? a.effect.getComputedTiming().progress || 0 : 0;
        const f = el.firstElementChild; if(f) st.friend(f, z0 + (seat - z0) * p, a ? { sit: 1 - p } : { on: G, sit: 1 });
        if(el.classList.contains("called")){       /* this one: a light behind it */
          const w = el.offsetWidth, z = z0 + w * .32, x = st.wx(el.offsetLeft + w / 2, z), Q = w * st.k(z);
          for(const [dy, q] of [[-.98, .92], [-.80, .92]]) st.puff(x, y0(el, z) + dy * Q, z, Q * q, [1, .93, .45], .95, 3);
        }
      }
      [...world.querySelectorAll(".cottage")].forEach((el, i) => cottage(el, P, i));
      for(const el of world.querySelectorAll(".landed")){       /* off the train and over to its own door: up over the roof first, and then nearer. Going there straight took it through its own house */
        const a = el.getAnimations ? el.getAnimations()[0] : null, t = a ? clamp(((a.effect.getComputedTiming().progress ?? 1) - .22) / .16, 0, 1) : 1, p = 1 - t * t * (3 - 2 * t), z0 = back(Math.min(H * 1.02, el.offsetTop + el.offsetHeight * .97)), f = el.firstElementChild;
        if(f) st.friend(f, z0 + (seat - z0) * p, a ? { sit: 1 - p } : { on: G, sit: 1 });
      }
      for(const el of world.querySelectorAll(".flower")){
        const w = age(el); if(!w.z){ const x = parseFloat(el.style.left), y = parseFloat(el.style.top); w.z = st.F * Math.max(.02, (G - st.cy) / (Math.min(H * .985, y + 14) - st.cy) - 1); w.x = st.wx(x, w.z); w.c = tint(el); }
        const k = clamp((st.t - w.t) * 3.4, 0, 1), up = st.calm ? 1 : 1 + Math.sin(k * 3.14) * .3 * (1 - k) - (1 - k) ** 3, s = 23 * st.k(w.z) * up, x = w.x - (roll - w.roll); if(up <= 0) continue;
        st.put(m("block"), M.at(x, G - s * .75, w.z, s * .10, s * 1.5, s * .10), rgb("#4f9d4b")); const h = chain(M.at(x, G - s * 1.65, w.z), M.rz(Math.sin(st.t * 1.7 + w.x) * .08), M.rx(1.12));
        st.put(m("daisy"), chain(h, M.at(0, 0, 0, s * .92)), w.c, { gloss: .1 }); st.put(m("ball"), chain(h, M.at(0, -s * .10, 0, s * .30, s * .20, s * .30)), BRASS, { gloss: .2 });
      }
      for(const el of world.querySelectorAll(".balloon")){
        const r = st.rect(el), z = zr * .55, k = r.w / 60 * st.k(z), x = st.wx(r.x, z), y = st.wy(r.y, z), c = tint(el); if(r.w < 1) continue;
        st.put(m("egg"), M.at(x + 30 * k, y + 31 * k, z, 25 * k), c, { gloss: .95 }); st.put(m("cone"), M.at(x + 30 * k, y + 67 * k, z, 4.5 * k, 7 * k, 4.5 * k), c, { gloss: .5 }); st.put(m("string"), M.at(x + 30 * k, y + 66 * k, z, 24 * k), WHITE, { glow: .5 });
      }
      puffs();
      for(const el of world.querySelectorAll(".rain")){ const r = st.rect(el), z = zr + st.F * .5, k = st.k(z), o = age(el); if(o.y == null) o.y = r.y; if(r.y > o.y + 2) st.puff(st.wx(r.cx, z), st.wy(r.cy, z), z, 4.2 * k, rgb("#6fb9e4"), .9, 2, 2.3); }
      const hill = world.querySelector(".tunnel"); if(hill) tunnel(hill, P);

      if(P.snow && !st.calm) for(let i = 0; i < 70; i++){ const q = dice(i + 3), z = st.F * (.1 + q() * 4), k = st.k(z), wide = W * k * 1.1, fall = H * k * .9; const y = ((q() + st.t * (.07 + q() * .04)) % 1) * fall; st.puff(st.cx + wrap(q() * wide - roll + Math.sin(st.t * .9 + i) * 20 * k, wide), st.wy(0, z) + y, z, (1.6 + q() * 2.2) * Math.sqrt(k) * 1.5, [1, 1, 1], .95, 2); }
      if(P.night) for(let i = 0; i < 16; i++){ const q = dice(i + 9), z = zr * (.5 + q() * 1.4), k = st.k(z), wide = W * k * 1.1; st.puff(st.cx + wrap(q() * wide - roll + Math.sin(st.t * .5 + i) * 60 * k, wide), G - u * kr * (.15 + q() * .8 + .12 * Math.sin(st.t * .8 + i * 2)), z, 9 * k, [1, .92, .5], .5 + .45 * Math.sin(st.t * 1.4 + i * 1.7), 3); }
      if(world.dataset.place === "autumn" && !st.calm) for(let i = 0; i < 22; i++){ const q = dice(i + 21), z = st.F * (.6 + q() * 3), k = st.k(z), wide = W * k * 1.1, y = ((q() + st.t * (.06 + q() * .04)) % 1) * (G - st.wy(0, z)); st.put(m("dot"), chain(M.at(st.cx + wrap(q() * wide - roll + Math.sin(st.t + i) * 40 * k, wide), st.wy(0, z) + y, z), M.rx(st.t * 1.3 + i), M.rz(st.t + i * 2), M.at(0, 0, 0, 5.5 * k, 1 * k, 3.6 * k)), rgb(P.tree[i % 2]), { gloss: .05, cast: false }); }
    }
  };
}
