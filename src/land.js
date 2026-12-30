/* The way in: not a page of buttons but a place. A path winds through a meadow and
 * splits, and beside it stand two of the games (or three, or all five: path.js says
 * which): a pond with a fish, a train going round, a bath, a house with somebody at the
 * door, a birthday table. His letter drives on in its little train to where it splits, the sun is lower
 * after every round, and at the far end is a tree that grows. Everything moves a little,
 * everybody looks at his finger, and whatever he presses squashes under it. A sheep
 * lives there. It waits by the path near the last game he played, and when he taps a
 * place the train sets off for it and the sheep leaps in first: a splash in the pond, a ride on the train, and so on.
 *
 * Where each one stands is where its button is on the page (style.css), so the
 * screen can be any shape. Without 3D the same buttons are cards with pictures on.
 *
 * At the end of the day the same meadow is asleep: see bedtime(), at the bottom.
 */
import { M, chain, shape, rgb, mix, dice, clamp } from "./stage.js";
import { MAKE as RAIL } from "./rail.js";
import { MAKE as CAKE } from "./cake.js";
import { outline as doorway } from "./doors.js";
import { friend } from "./art.js";
import { PLOW, plowTruck } from "./snow.js";
import { models } from "./garden.js";      /* and garden.js has the trees from here: neither uses the other before something is drawn */

const H2 = Math.PI / 2, DARK = rgb("#3b352e"), BRASS = rgb("#f3cd62"), WOOD = rgb("#8a6440"), WHITE = [.97, .97, .96], IRON = rgb("#8b8f96"), RED = rgb("#dd5347"), GOLD = rgb("#ffb52e");
const ARCH = [.32, .43, .15], outline = (w, h, r, inn = 0) => doorway(w * 1000, h * 1000, r * 1000, inn * 1000).map(p => [p[0] / 1000, p[1] / 1000]);      /* it counts in whole pixels */
const disc = (r = 1, n = 40) => shape.spin([[0, 0], [r, 0], [r * 1.002, .02]], n, .9);
const MINE = {
  ball: () => shape.ball(10), dot: () => shape.ball(4), lump: RAIL.lump,
  /* the same lumps with far fewer corners, for stones and for trees a long way off */
  rough: () => shape.ball(5, p => p.map(v => v * (1 + .09 * Math.sin(p[0] * 5 + 1) * Math.cos(p[1] * 4 + p[2] * 5)))),
  box: () => shape.box(1, 1, 1, .05), soft: () => shape.box(1, 1, 1, .2),
  disc: () => disc(), ring: () => shape.tube(Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 6.28318; return [Math.cos(a), 0, Math.sin(a)]; }), .018, 6, true),
  tub: () => shape.spin([[0, -.03], [.27, -.03], [.36, -.09], [.42, -.24], [.45, -.345], [.475, -.36], [.485, -.38], [.475, -.40], [.445, -.40], [.42, -.37], [.38, -.22], [.28, -.12], [0, -.12]], 48, .5),
  pipe: () => shape.tube([[.36, 0, 0], [.36, -.3, 0], [.36, -.72, 0], [.345, -.83, 0], [.30, -.91, 0], [.22, -.94, 0], [.13, -.93, 0], [.09, -.88, 0]], .017, 10),
  rose: () => shape.spin([[0, -.07], [.025, -.07], [.035, -.03], [.095, 0], [.095, .014], [0, .014]], 24, .5),
  cloth: () => { const t = []; const N = 60, P = (i, r, y, w) => { const a = i / N * 6.28318, q = r * (1 + w * Math.cos(a * 10)); return [Math.cos(a) * q, y, Math.sin(a) * q]; }, rows = [[0, -.30, 0], [.44, -.30, 0], [.463, -.29, 0], [.475, -.24, .008], [.495, -.10, .045]];
    for(let k = 0; k < rows.length - 1; k++) for(let i = 0; i < N; i++){ const a = P(i, ...rows[k]), b = P(i + 1, ...rows[k]), c = P(i + 1, ...rows[k + 1]), d = P(i, ...rows[k + 1]); if(k) t.push([a, b, c]); t.push([a, c, d]); } return shape.raw(t); },
  leaf: () => shape.slab(outline(...ARCH, .006).map(p => [p[0] + ARCH[0] / 2, p[1]]), .035, .010),
  hole: () => shape.slab(outline(...ARCH), .01, .002), pane: () => shape.slab(outline(.17, .13, .08).map(p => [p[0], p[1]]), .01, .003),
  arch: () => { const l = outline(...ARCH, -.012); l.pop(); l.pop(); return shape.tube([[l[0][0], 0, 0], ...l.map(p => [...p, 0]), [l[l.length - 1][0], 0, 0]], .022, 10); },
  smile: () => shape.tube(Array.from({ length: 11 }, (_, i) => { const a = .35 + i / 10 * 2.0; return [Math.cos(a), Math.sin(a), 0]; }), .16, 6),
  tail: () => shape.ball(8, p => [p[0] * .5 - .5, p[1] * (.35 + Math.max(0, -p[0]) * .75), p[2] * .16])
};
/* Where the road goes: each time he drives on, he gets to somewhere else. a and b are the ground,
   hill the hills behind it, tree and bloom what grows there, more what else stands about */
const VIEW = {
  meadow: { a: "#80c763", b: "#5fae4e", hill: ["#8fcb74", "#74b968"], tree: ["#4f9f45", "#6fbb52"], bloom: ["#ffffff", "#ffb3cd", "#ffe07a"], more: [] },
  farm: { a: "#9acb5c", b: "#7bb248", hill: ["#c9d873", "#a9c75e"], tree: ["#4c9a40", "#5fae48"], bloom: ["#ff8f7a", "#ffffff", "#ffd35c"], apples: true, more: [["house", 2, .50, .54], ["bale", 5, .24, .20]] },
  autumn: { a: "#b9c25c", b: "#9aa948", hill: ["#e3b35c", "#d2964a"], tree: ["#e08a2e", "#eab03c", "#d4613a"], bloom: ["#fff3cf", "#f08a5d", "#ffd35c"], more: [["house", 1, .46, .50], ["leaves", 26, .05, .04]] },
  snow: { a: "#eef5fa", b: "#d9e7f1", hill: ["#f7fbfd", "#dfebf3"], tree: ["#4f9583", "#5fa592"], bloom: ["#ffffff"], fir: true, more: [["snowman", 2, .24, .40], ["house", 1, .46, .50]] }
};
const SKY = { meadow: "#5db7ea", farm: "#56b6ee", autumn: "#7db2d8", snow: "#94c4e4" };
/* how long the ride is, in seconds, past this many games */
export const rideFor = n => 3 + .3 * Math.min(3, n);
/* The pieces that are not only here: the opening page (open.js) stands in the same meadow,
   with the same trees, the same train and the same sheep. S() is the stage, once there is one. */
export const PARTY = ["#4aa3df", "#ef5d6c", "#5dbb63", "#ffd23f", "#a56de2"].map(rgb), HUES = [[.75, .92, 1], [1, .80, .92], [.80, 1, .88], [1, .95, .75]];
const GREEN = ["#4f9f45", "#6fbb52"].map(rgb), BLOOM = ["#ffffff", "#ffb3cd", "#ffe07a"].map(rgb), STONE = ["#cfc6b4", "#b9b1a2", "#ded6c6"].map(rgb);
export function kit(S){
  const m = n => S().mesh("land-" + n, MINE[n]), rail = n => S().mesh("rail-" + n, RAIL[n]), cake = n => S().mesh("cake-" + n, CAKE[n]);
  const wave = (sp, by = 0) => S().calm ? 0 : Math.sin(S().t * sp + by);
  const GROW = {
    stone(o, G){ S().put(m("rough"), chain(M.at(o.x, G - o.s * .1, o.z), M.ry(o.r * 6), M.at(0, 0, 0, o.s, o.s * .6, o.s * .85)), STONE[o.n * 3 | 0], { gloss: .12 }); },
    tree(o, G, far){
      const s = o.s, c = o.col || GREEN[o.c % 2], b = mix(c, [1, 1, .5], .10 * o.r), sway = wave(.9, o.n * 6) * s * .008, G0 = G + (o.z > far ? s * .10 : 0); S().put(rail("trunk"), M.at(o.x, G0, o.z, s * .15, s * .46, s * .15), WOOD, { gloss: .04 });
      for(const [x, y, z, k, q] of [[0, -.60, 0, .27, b], [-.17, -.46, -.05, .19, c], [.17, -.49, .02, .20, c]]) S().put(m(o.z > far * .6 ? "rough" : "lump"), chain(M.at(o.x + x * s + sway, G0 + y * s, o.z + z * s), M.ry((o.n + x) * 6), M.at(0, 0, 0, s * k)), q, { kind: 5, gloss: .05 });
      if(o.apples && o.z < far * .8) for(let i = 0; i < 9; i++) S().put(m("dot"), M.at(o.x + sway + Math.cos(i * 2.4) * s * .24 * (i % 3 ? 1 : .5), G0 - s * (.50 + .05 * (i * 5 % 7) - .10), o.z - s * (.24 + (i % 3 ? -.05 : .03)), s * .034), RED, { gloss: .6, cast: false });
      if(o.z <= far) S().touch(o.x, G - 3, o.z, s * .2, .34);
    },
    bush(o, G){ const s = o.s * .30, c = o.col || GREEN[(o.c + 1) % 2]; for(const [a, b, k] of [[-.40, .20, .32], [.03, .28, .42], [.42, .18, .30]]) S().put(m("lump"), M.at(o.x + a * s, G - b * s, o.z, k * s), c, { kind: 5, gloss: .05 }); if(o.n > .4) for(let i = 0; i < 5; i++) S().put(m("dot"), M.at(o.x + (i / 4 - .5) * s * .8, G - s * (.36 + .16 * Math.sin(i * 2.3)), o.z - s * .33, s * .055), BLOOM[o.c % 3], { gloss: .2, cast: false }); },
    bloom(o, G){ const s = o.s * .040, x = o.x + wave(1.4, o.n * 9) * s * .12; S().put(rail("daisy"), chain(M.at(x, G - s * 1.1, o.z), M.rx(.55), M.ry(o.n * 6), M.at(0, 0, 0, s)), o.col || BLOOM[o.c % 3], { gloss: .05 }); S().put(m("dot"), M.at(x, G - s * 1.25, o.z - s * .1, s * .32), BRASS, { gloss: .1, cast: false }); },
    tuft(o, G){ S().put(rail("tuft"), chain(M.at(o.x, G, o.z), M.ry(o.n * 6), M.at(0, 0, 0, o.s * .062)), o.col ? mix(o.col, [0, 0, 0], .10 * o.r) : mix(rgb("#559f47"), rgb("#78bb5e"), o.r), { gloss: 0, cast: false }); },
    fir(o, G){ const s = o.s * .80, on = (n, t, c, p) => S().put(rail(n), t, c, p); on("trunk", M.at(o.x, G, o.z, s * .12, s * .4, s * .12), WOOD, { gloss: .04 }); for(const [y, w, h] of [[.22, .40, .50], [.50, .32, .44], [.76, .22, .40]]){ on("cone", M.at(o.x, G - y * s, o.z, w * s, h * s, w * s), o.col, { gloss: .05 }); on("cone", M.at(o.x, G - (y + h * .36) * s, o.z, w * s * .70, h * s * .68, w * s * .70), WHITE, { gloss: .1 }); } S().touch(o.x, G - 3, o.z, s * .3, .26); },
    leaves(o, G){ S().put(m("dot"), chain(M.at(o.x, G - 2, o.z), M.ry(o.n * 6), M.at(0, 0, 0, o.s * .040, o.s * .008, o.s * .024)), o.col, { gloss: .1, cast: false }); },
    bale(o, G){ const s = o.s * .22; S().touch(o.x, G - 3, o.z, s * .6, .3); S().put(rail("disc"), chain(M.at(o.x, G - s * .42, o.z), M.ry(.5 + o.n), M.rx(H2), M.at(0, 0, 0, s * .46, s * 2.8, s * .46)), rgb("#e6bf5a"), { kind: 5, gloss: .02 }); },
    house(o, G, far, snow){ const s = o.s * .46, on = (n, a, b, c, w, h, d, col, p) => S().put(m(n), M.at(o.x + a * s, G - b * s, o.z + c * s, w * s, h * s, d * s), col, p);
      on("box", 0, .30, 0, .95, .62, .60, rgb(snow ? "#c9644c" : "#fbf0dc"), { gloss: .03 }); S().put(rail("gable"), chain(M.at(o.x, G - s * .60, o.z), M.ry(H2), M.at(0, 0, 0, s * .40, s * .40, s * .56)), snow ? WHITE : rgb("#c9573f"), { gloss: .05 }); on("box", .27, .90, .05, .13, .34, .13, rgb("#b98a6a"));
      on("box", 0, .19, -.30, .19, .38, .05, rgb("#3d7fa8"), { gloss: .3 }); for(const e of [-.29, .29]){ on("box", e, .34, -.295, .22, .22, .04, WHITE); on("box", e, .34, -.312, .165, .165, .03, snow ? rgb("#ffd873") : rgb("#9fd3ea"), { gloss: .6, glow: snow ? .6 : 0 }); }
      S().touch(o.x, G - 3, o.z, s * .6, .3); if(!S().calm) for(let i = 0; i < 3; i++){ const a = (S().t * .22 + i / 3) % 1; S().puff(o.x + s * (.27 + a * .22), G - s * (1.08 + a * .62), o.z, s * (.05 + a * .10), [1, 1, 1], .55 * (1 - a)); } },
    snowman(o, G){ const s = o.s * .30, on = (n, a, b, c, w, h, d, col, p) => S().put(S().mesh("snow-" + n, n === "tyre" ? RAIL.tyre : MINE[n]), M.at(o.x + a * s, G - b * s, o.z + c * s, w * s, h * s, d * s), col, p); S().touch(o.x, G - 3, o.z, s * .4, .3);
      for(const [y, k] of [[.27, .33], [.70, .24], [1.02, .17]]) on("ball", 0, y, 0, k, k, k, WHITE, { gloss: .12 }); for(const e of [-1, 1]) on("dot", e * .06, 1.06, -.155, .024, .024, .024, DARK, { gloss: .5 });
      S().put(rail("cone"), chain(M.at(o.x, G - 1.0 * s, o.z - .15 * s), M.rx(-H2 * .9), M.at(0, 0, 0, .034 * s, .16 * s, .034 * s)), rgb("#f0862b")); on("tyre", 0, .87, 0, .20, .32, .20, RED); for(const y of [.62, .74]) on("dot", 0, y, -.238, .024, .024, .024, DARK); on("tyre", 0, 1.14, 0, .20, .10, .20, rgb("#3d7fa8")); on("ball", 0, 1.17, 0, .15, .13, .15, rgb("#3d7fa8")); on("dot", 0, 1.32, 0, .045, .045, .045, WHITE); }
  };
  const wheel = (on, t, x, r, z, spin) => { const c = chain(t, M.at(x, -r, z), M.rz(spin), M.rx(H2), M.at(0, 0, 0, r)); on(rail("tyre"), c, DARK, { gloss: .35 }); on(rail("disc"), c, BRASS, { gloss: .4 }); };
  /* the engine and a truck, nose along x, standing at t; `on` puts a thing down, `spin` turns the wheels */
  function loco(on, t, spin, paint = RED){
    const at = (x, y, z = 0, k = 1) => chain(t, M.at(x - 57, y - 100, z, k)), lying = (x, y) => chain(at(x, y), M.rz(-H2));
    on(rail("sole"), at(57, 84), DARK, { gloss: .3 }); on(rail("boiler"), lying(74, 57), paint, { gloss: .6 }); for(const x of [60, 84]) on(rail("band"), lying(x, 57), BRASS, { gloss: .7 });
    on(rail("cabin"), at(31, 48), paint, { gloss: .55 }); on(rail("roof"), at(31, 11), DARK, { gloss: .35 }); for(const z of [-24.6, 24.6]) on(rail("pane"), chain(at(31, 39, z), M.at(0, 0, 0, 29, 26, 3)), rgb("#cfeaf7"), { gloss: .9, glow: .25 });
    on(rail("chimney"), at(87, 35), DARK, { gloss: .35 }); on(rail("lip"), at(87, 10), BRASS, { gloss: .7 }); on(rail("dome"), at(66, 34), BRASS, { gloss: .8 }); on(m("ball"), at(108, 57, 0, 7), rgb("#fff3bf"), { glow: .9 }); on(rail("plough"), at(105, 83), DARK, { gloss: .3 });
    for(const z of [-21, 21]) for(const [x, r] of [[24, 15], [56, 15], [88, 11]]) wheel(on, t, x - 57, r, z, spin);
  }
  function truck(on, t, col, i, spin){
    const y = -62; on(rail("sole"), chain(t, M.at(0, y + 42, 0, .96, .6, .4)), DARK); on(rail("tub"), chain(t, M.at(0, y + 21, 0)), col, { gloss: .55 }); on(rail("brim"), chain(t, M.at(0, y + 2, 0)), mix(col, [1, 1, 1], .34), { gloss: .5 });
        for(let j = 0; j < 5; j++) on(m("ball"), chain(t, M.at(-28 + j * 14, y - 4 - (j % 2) * 5, (j % 2 ? 8 : -7), 11)), [RED, GOLD, rgb("#a56de2")][(j + i) % 3], { gloss: .7 }); for(const z of [-21, 21]) for(const x of [-24, 24]) wheel(on, t, x, 12, z, spin);
  }
  /* The sheep. x, y, z in the world, s how long it is; `way` turns it (its nose points along x), `tilt`
     lifts the nose, `run` stretches the legs out, `squash` as it lands */
  const WOOL = [1, .985, .95], FACE = rgb("#f0d3b8"), LEG = rgb("#6d5646");
  const CURLS = Array.from({ length: 22 }, (_, i) => { const y = 1 - (i + .5) / 11, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  function sheep(x, y, z, s, way, tilt = 0, run = 0, squash = 0, nod = 0){
    const B = chain(M.at(x, y, z), M.ry(way), M.rz(tilt), M.at(0, 0, 0, s * (1 + squash * .25), s * (1 - squash * .4), s * (1 + squash * .25))), on = (n, t, c, o) => S().put(m(n), chain(B, t), c, o);
    for(const [a, b, q] of [[.15, .10, 1], [.15, -.10, 1], [-.17, .10, -1], [-.17, -.10, -1]]) on("soft", chain(M.at(a, -.25, b), M.rz(-q * run * 1.0), M.at(0, .12, 0, .075, .26, .075)), LEG, { gloss: .2 });
    on("ball", M.at(-.03, -.42, 0, .30, .23, .22), WOOL, { gloss: 0 });
    for(const [a, b, c] of CURLS) on("dot", M.at(-.03 + a * .27, -.42 + b * .20, c * .19, .105), WOOL, { gloss: 0, glow: .06 });
    on("dot", M.at(-.36, -.46, 0, .075), WOOL, { gloss: 0 });
    const h = chain(M.at(.31, -.60, 0), M.rz(.10 + nod)); on("ball", chain(h, M.at(.02, 0, 0, .145, .155, .135)), FACE, { gloss: .1 }); on("ball", chain(h, M.at(.10, .055, 0, .105, .085, .10)), mix(FACE, [1, 1, 1], .35), { gloss: .1 });
    for(const [a, b, c] of [[-.02, -.13, 0], [-.05, -.12, .08], [-.05, -.12, -.08], [.05, -.13, .045], [.05, -.13, -.045]]) on("dot", chain(h, M.at(a, b, c, .075)), WOOL, { gloss: 0, glow: .06 });
    for(const e of [-1, 1]){ on("ball", chain(h, M.at(-.03, -.02, e * .155), M.rx(e * .5), M.at(0, 0, 0, .045, .030, .085)), FACE, { gloss: .1 }); on("dot", chain(h, M.at(.115, -.045, e * .066, .042)), WHITE, { gloss: .8 }); on("dot", chain(h, M.at(.142, -.045, e * .068, .026)), DARK, { gloss: .8 }); on("dot", chain(h, M.at(.115, .045, e * .092, .026, .018, .020)), rgb("#ffa48f"), { cast: false }); }
    on("dot", chain(h, M.at(.198, .030, 0, .022, .017, .030)), rgb("#c9685c"), { gloss: .4 });
  }
  /* somebody with eyes, with their feet at a point in the world; w is how wide */
  function stands(svg, x, y, z, w, o = {}){
    const st = S(), k = st.k(z), W = w / k, H = W * 1.3, cx = st.cx + (x + st.dx - st.cx) / k, b = st.cy + (y - st.cy) / k;
    st.friend(svg, z, { rect: { x: cx - W / 2, y: b - H * .972, w: W, h: H, cx, cy: b - H / 2 }, ...o });
  }
  /* the tree at the end of the path, in blossom so it is like no other tree. s is how tall */
  function blossom(x, y, z, s, more = 0){
    const on = (mesh, t, c, o) => S().put(mesh, t, c, o), sway = wave(.8) * s * .010, r = dice(5), leaf = [rgb("#5cae50"), rgb("#7cc561"), rgb("#6bb858")];
    S().touch(x, y - 3, z, s * .26, .32); on(rail("trunk"), M.at(x, y, z, s * .17, s * .52, s * .17), WOOD, { gloss: .04 });
    const lumps = [[0, -.72, .02, .30], [-.23, -.55, -.04, .21], [.24, -.57, -.02, .22], [-.02, -.52, -.14, .20], [.13, -.84, .02, .18], [-.15, -.82, 0, .18]];
    lumps.forEach(([a, b, c, k], i) => on(m("lump"), chain(M.at(x + a * s + sway * (-b), y + b * s, z + c * s), M.ry(i * 2.1), M.at(0, 0, 0, s * k * (1 + more * .08))), leaf[i % 3], { kind: 5, gloss: .05 }));
    for(let i = 0; i < 84; i++){ const [a, b, c, k] = lumps[i % 6], u = r() * 6.283, v = r() * 1.7 - .75, q = Math.sqrt(1 - Math.min(1, v * v)) * k * .98, d = .012 + r() * .009;
      on(m("dot"), M.at(x + (a + Math.cos(u) * q) * s + sway * (-b), y + (b - v * k * .98) * s, z + (c - Math.abs(Math.sin(u)) * q) * s, d * s), i % 4 ? rgb("#ffc4d8") : WHITE, { gloss: .1, cast: false }); }
  }
  /* a family of ducks, one behind the other: a big one and three small ones */
  function duck(x, y, z, s, yaw){
    const Y = rgb("#ffd23a"), O = { gloss: .5 }, d = chain(M.at(x, y - s * .55, z), M.ry(yaw), M.at(0, 0, 0, s * .52)), on = (mesh, t, c, o) => S().put(mesh, t, c, o);
    S().touch(x, G0(), z, s * .5, .3);
    on(m("ball"), chain(d, M.at(-.1, .35, 0, 1, .64, .72)), Y, O); on(m("ball"), chain(d, M.at(.42, -.42, 0, .56)), Y, O); on(m("dot"), chain(d, M.at(-.95, .05, 0, .34, .24, .30)), Y, O); on(m("dot"), chain(d, M.at(1.0, -.32, 0, .30, .13, .24)), rgb("#f2822b"), O);
    for(const e of [-1, 1]){ on(m("dot"), chain(d, M.at(.72, -.56, e * .34, .10)), DARK, O); on(m("dot"), chain(d, M.at(-.05, 1.0, e * .3, .22, .08, .16)), rgb("#f2822b"), O); }
    function G0(){ return y - 2; }
  }
  return { m, rail, cake, wave, wheel, GROW, loco, truck, sheep, stands, blossom, duck };
}

/* what stands where, from the front of it to the middle */
const DEEP = { pop: .40, train: .46, wash: .34, peek: .34, party: .44, plow: .40, picnic: .40, robot: .30, slide: .36, mail: .34, wagons: .34, book: .36 }, HUE = { picnic: 145, robot: 28, slide: 205, mail: 328, wagons: 205, book: 145, pop: 328, train: 28, wash: 205, peek: 145, party: 268, plow: 4 };

/* way: what the path has to show. { late: how low the sun is, tree: how tall, walk: he has just
   come from a game, past: the games he rides past then, the latest first, view: what it looks like here,
   from: and what it looked like where he comes from, born: the places that were not there before, ducks: today's surprise } */
export function meadow(host, letters, last = "pop", way = {}){
  let st, G = 0, far = 0, made = "", stuff = [], unit = 100, rest = [], jump = null, home = null, end = null, t0 = 0, track = null, stop = 0, doors = {}, trip = null, gone = [], pan = 0;
  const V = VIEW[way.view] || VIEW.meadow, RIDE = way.walk ? rideFor((way.past || []).length) : 0, OLD = VIEW[way.from] || V;
  for(const v of [V, OLD]) v.col = v.col || { tree: v.tree.map(rgb), bloom: v.bloom.map(rgb), a: rgb(v.a), b: rgb(v.b), hill: v.hill.map(rgb) };
  /* where the old place ends: further left the further away it is, but never out of sight behind him */
  let edge = null; const bound = z => edge ? Math.max(edge[0] + edge[1] * z, edge[2]) : -1e9, kindOf = (x, z) => x < bound(z) ? OLD : V;
  const { m, rail, cake, wave, wheel, GROW, loco, truck, sheep, stands, blossom, duck } = kit(() => st), T = models(() => st);
  /* in the order the path comes to them. The one he has just been in is behind him, and last */
  const spots = [...host.querySelectorAll("[data-game]:not([hidden])")].sort((a, b) => (a.dataset.slot || "").localeCompare(b.dataset.slot || "")).map((el, i) => ({ el, game: el.dataset.game, i, slot: el.dataset.slot || "", born: way.born?.includes(el.dataset.game), q: 0, v: 0, svg: null }));
  const pal = host.querySelector("#pal:not([hidden])"), fork = spots.filter(p => p.slot && p.slot !== "back").length, hop = { t: -9 };
  /* a line, and how far along it every point is */
  const rails = line => { const at = [0]; for(let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); return { line, at, all: at[at.length - 1] }; };
  const along = (t, s) => { let i = 1; while(i < t.line.length - 1 && t.at[i] < s) i++; const a = t.line[i - 1], b = t.line[i], f = (s - t.at[i - 1]) / (t.at[i] - t.at[i - 1] || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const age = () => st.calm ? 99 : (performance.now() - t0) / 1000;
  const spring = t => t <= 0 ? 0 : 1 - Math.exp(-t * 7) * Math.cos(t * 13);
  const who = document.createElement("div"); /* never the same letter in two places: with four letters the pond has its fish instead */
  const less = Math.max(0, spots.length - letters.length);
  spots.forEach((s, i) => { if(i < less) return; who.innerHTML = friend(letters[i - less], HUE[s.game]); s.svg = who.firstElementChild; });
  /* the games behind him, further and further back. The one that is still there to go back to is there already */
  const behind = (way.past || []).map((game, i) => { const c = letters[spots.length - less + i]; if(c) who.innerHTML = friend(c, HUE[game]); return { game, slot: "past", q: 0, v: 0, svg: c ? who.firstElementChild : null, el: null }; });

  /* the button on the page, as a place on the ground */
  function stand(s){
    const r = s.r || st.rect(s.el), name = s.r ? 0 : s.el.lastElementChild.offsetHeight, foot = r.b - name;
    const z0 = st.F * ((G - st.cy) / (foot - st.cy) - 1); let z = z0, S = r.w * st.k(z0);
    z = z0 + DEEP[s.game] * S; S = r.w * st.k(z);
    return { r, foot, z, S, X: st.wx(r.cx, z) };
  }

  /* ---------- the path, and what grows beside it ---------- */
  /* a point on the screen, as a place on the ground */
  const ground = (sx, sy) => { const z = st.F * ((G - st.cy) / (sy - st.cy) - 1); return [st.wx(sx, z), z]; };
  /* a smooth line through all of them */
  const curve = all => { const line = [];
    for(let i = 0; i < all.length - 1; i++) for(let j = 0; j < 14; j++){
      const p = [all[Math.max(0, i - 1)], all[i], all[i + 1], all[Math.min(all.length - 1, i + 2)]], t = j / 14;
      line.push([0, 1].map(k => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t)));
    } return line; };
  function plant(at){
    const pts = at.map(p => [p.X, p.z - DEEP[p.game] * p.S - p.S * .13]), a = pts[0], n = at.length, wide = at[0].S * (fork ? .085 : .115), lying = st.W > st.H;
    home = end = null; gone = []; pan = 0; let lines;
    if(!fork) lines = [curve([[a[0] + (lying ? -1.6 : 1.2) * at[0].S, a[1] - at[0].S * (lying ? .1 : 1.1)], ...pts, [pts[n - 1][0] + at[n - 1].S * (lying ? 1.5 : -.12), pts[n - 1][1] + at[n - 1].S * .1]])];
    else {
      const r = pal ? st.rect(pal) : { cx: st.W * .5, b: st.H * .95, w: 60, h: 80 }, css = getComputedStyle(host), pc = v => parseFloat(css.getPropertyValue(v)) / 100;
      home = { r, sx: r.cx, sy: r.b, w: r.w, at: ground(r.cx, r.b + r.w * .10) }; home.W = r.w * st.k(home.at[1]);
      /* How far he has come. He sets off beside the game he has just played, and the ones before it are
         further from the road: the further away a thing is, the slower it goes by */
      const ry = r.b + r.h * (lying ? .02 : .10), q = lying ? at[0].r.w * .85 : st.W * .46; if(way.walk) pan = st.W * (lying ? 1.25 : 2.2) * st.k(home.at[1]);
      if(pan) behind.forEach((p, i) => { const [sx, when, foot, w] = [[lying ? .50 : .64, 1, ry - r.w * (lying ? .62 : 1.12), q], [.78, .78, st.H * (lying ? .47 : .57), q * .74], [.24, .95, st.H * (lying ? .40 : .46), q * .60]][i];
        const z = ground(0, foot)[1], k = st.k(z), cx = st.W * sx - when * pan / k, rect = { x: cx - w / 2, y: foot - w * 1.05, w, h: w * 1.05, b: foot, cx }; gone.push({ p, ...stand({ r: rect, game: p.game }), r: rect, game: p.game }); });
      if(way.bridge) gone = gone.filter(g => Math.abs(g.X - brook(g.z)) > g.S * .5 + home.W);      /* nobody stands in the water */
      /* where the ground changes: the game he can go back to is still on the old side */
      if(OLD !== V){ const b = at.find(p => p.slot === "back"), sx = b ? b.r.x + b.r.w + st.W * .03 : st.W * (lying ? .10 : .16), sy = b ? b.r.b : st.H * (lying ? .70 : .88), p0 = ground(sx + st.W * .12, st.H), p1 = ground(sx, sy), m = (p1[0] - p0[0]) / (p1[1] - p0[1]); edge = [p0[0] - m * p0[1], m, st.W * (lying ? -.45 : -.85)]; } else edge = null;
      const ex = st.W * pc("--tx"), ey = st.H * pc("--ty"); end = { sx: ex, sy: ey, at: ground(ex, ey), h: st.H * pc("--th") };
      const start = ground(-r.w * 1.6, ry), from = start, LEFT = Array.from({ length: 5 }, (_, i) => [start[0] - (pan + st.W * .6) * (5 - i) / 5, start[1] + (i % 2 ? 1 : -1) * r.w * .10]), N = 14 * (LEFT.length + 1), here = [home.at[0], home.at[1]], ways = pts.filter((_, i) => at[i].slot !== "back");
      const over = lying ? [end.at] : [ground(st.W * .64, st.H * .47), end.at];
      lines = fork > 2 ? [curve([...LEFT, from, here, ...ways, end.at])] : [curve([...LEFT, from, here, ways[0], ...over]), curve([here, ways[1], [ways[1][0] + at[1].S * .5, ways[1][1] + at[1].S * .06]])];
      /* the train's way in: along the road, and then a little to the side, so that he sees all of it
         and the letter does not stand in front of the engine */
      const nose = ground(r.cx + r.w * 1.15, r.b - r.w * .16), on = ground(r.cx + r.w * 2.3, r.b - r.w * .55);
      track = rails([...curve([...LEFT, from, here, nose, on])]); stop = track.at[N] + home.W * GAP; doors = Object.fromEntries(at.map((p, i) => [p.game, { to: pts[i], mid: !lying && p.slot === "0" ? lines[0][N + 6] : null }]));
    }
    const line = lines.flat();
    const strip = (w, y) => lines.flatMap(line => { const L = line.map((p, i) => { const q = line[Math.max(0, i - 1)], r = line[Math.min(line.length - 1, i + 1)], dx = r[0] - q[0], dz = r[1] - q[1], l = Math.hypot(dx, dz) || 1, e = w * (1 + .10 * Math.sin(i * 1.3) + .06 * Math.sin(i * 2.9)) * (st.W > st.H ? 1 : Math.sqrt(clamp((line.length - i) / 8, .02, 1))); return [[p[0] - dz / l * e, y, p[1] + dx / l * e], [p[0] + dz / l * e, y, p[1] - dx / l * e]]; }), o = [];
      for(let i = 0; i < L.length - 1; i++) for(const v of [L[i][0], L[i][1], L[i + 1][1], L[i][0], L[i + 1][1], L[i + 1][0]]) o.push(...v, 0, -1, 0); return o; });
    if(way.bridge && pan) stream();
    st.remesh("land-edge", () => strip(wide * 1.18, G - 1)); st.remesh("land-path", () => strip(wide, G - 2));
    const r = dice(41 + (way.seed || 0) * 7); stuff = [];
    const off = (x, z) => way.bridge && pan && Math.abs(x - brook(z)) < home.W * 1.5 ? 0 : Math.min(...line.map(p => Math.hypot(p[0] - x, p[1] - z))) / wide;
    for(const line of lines) for(let i = 0; i < line.length; i++) for(const e of [-1, 1]) if(r() < .42 && !at.some(q => Math.hypot(line[i][0] - q.X, line[i][1] - q.z) < q.S * .56) && !(home && Math.hypot(line[i][0] - home.at[0], line[i][1] - home.at[1]) < wide * 3)){ const p = line[i], q = line[Math.min(line.length - 1, i + 1)], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, k = wide * (1.12 + r() * .2); stuff.push({ what: "stone", x: p[0] - dz / l * e * k, z: p[1] + dx / l * e * k, s: wide * (.13 + r() * .13), r: r(), n: r() }); }
    /* the sheep waits on the nearest open patch of grass: not in front of a game, a name or the button */
    const TOP = { pop: .30, train: .08, wash: .10, peek: .02, party: .02, plow: .10, picnic: .26, robot: .02, slide: .10, mail: .04, wagons: .20, book: .12 }, sw = at[0].r.w * (fork ? .36 : .46), sh = at[0].r.w * (fork ? .30 : .38), spot = [];
    const keep = home ? [...at, { r: { x: home.r.x - 6, y: home.r.y, w: home.r.w * (pal ? 2.35 : 1) + 12, h: home.r.h, b: home.r.b + 10 } }, { r: { x: end.sx - end.h * .36, y: end.sy - end.h, w: end.h * .72, h: end.h, b: end.sy + 4 } }] : at;
    for(let sy = st.H * .24; sy < st.H * .985; sy += st.H * .02) for(let sx = sw * .6; sx < st.W - sw * .55; sx += st.W * .02)
      if(keep.every(p => sx + sw / 2 < p.r.x + p.r.w * .03 || sx - sw / 2 > p.r.x + p.r.w * .97 || sy < p.r.y + p.r.h * TOP[p.game] || sy - sh > p.r.b)) spot.push([sx, sy]);
    rest = at.map(p => { let best = null, d = 1e9; for(const q of spot){ const e = Math.hypot(q[0] - p.r.cx, (q[1] - sh / 2) - (p.r.y + p.r.h * .6)) + (fork ? (st.H - q[1]) * .8 : 0); if(e < d){ d = e; best = q; } }
      if(!best) best = [st.W * .5, st.H * .97]; const z = st.F * ((G - st.cy) / (best[1] - st.cy) - 1); return { x: st.wx(best[0], z), z, sx: best[0], sy: best[1] }; });
    /* on the screen: is there room for something this big, standing here? */
    const free = (sx, sy, w, h, near) => sx > st.W - 70 && sy - h < 66 || near > 0 && rest.some(q => Math.abs(sx - q.sx) < (w + sw) / 2 && sy > q.sy - sh && sy - h < q.sy) ? false : keep.every(p => sx + w / 2 < p.r.x - near || sx - w / 2 > p.r.x + p.r.w + near || sy < p.r.y + p.r.h * .16 || sy - h > p.r.b);
    const small = ["bloom", "tuft", "leaves"], put = (what, x, z, s, c, big = !small.includes(what)) => {
      const T = kindOf(x, z), C = T.col; if(T.fir && (what === "bloom" || what === "tuft")) return false;
      stuff.push({ what: what === "tree" && T.fir ? "fir" : what, x, z, s, r: r(), n: r(), big, c, apples: T.apples, snow: T.fir, col: T === VIEW.meadow ? null : what === "bloom" ? C.bloom[c % C.bloom.length] : what === "tuft" ? C.b : what === "bush" && T.fir ? [.95, .97, 1] : C.tree[c % C.tree.length] }); return true; };
    const u = at[0].r.w * (fork ? .78 : 1); let bed;
    for(const [what, n, w, h, tries] of [["tree", 7, .44, .64, 260], ["bush", 9, .30, .20, 200], ["bloom", 34, .06, .08, 260], ["tuft", 80, .08, .08, 400]]) for(let i = 0, got = 0; i < tries && got < n; i++){
      /* flowers grow in patches of a kind, not one here and one there */
      if(what === "bloom" && i % 7 === 0) bed = [st.H * (.17 + r() * .87), st.W * (r() * 1.1 - .05), r() * 3 | 0];
      const patch = what === "bloom", sy = patch ? bed[0] + (r() + r() - 1) * u * .26 : st.H * (.17 + r() * .87), sx = patch ? bed[1] + (r() + r() - 1) * u * .42 : st.W * (r() * 1.1 - .05), z = st.F * ((G - st.cy) / (sy - st.cy) - 1), x = st.wx(sx, z), k = (.82 + r() * .4), big = what === "tree" || what === "bush"; if((what === "tree" || fork && big) && sy > st.H * .9) continue;
      if(z > far * .97 || off(x, z) < (big ? 2.2 : 1.35) || !free(sx, sy, w * u * k, h * u * k, big ? u * .05 : -u * .02)) continue;
      if(big && stuff.some(o => o.big && Math.hypot(o.x - x, o.z - z) < (o.s + u * k * st.k(z)) * .33)) continue;
      if(put(what, x, z, u * k * (what === "tree" ? .86 : 1) * st.k(z), patch ? bed[2] : i)) got++;
    }
    /* what there is only here */
    const own = (x, z, big) => z < far * .97 && off(x, z) > (big ? 2.2 : 1.35) && !(big && stuff.some(o => o.big && Math.hypot(o.x - x, o.z - z) < (o.s + u * st.k(z)) * .33));
    for(const [what, n, w, h] of V.more) for(let i = 0, got = 0; i < 260 && got < n; i++){ const big = what !== "leaves", sy = st.H * (big ? .20 + r() * .66 : .2 + r() * .8), sx = st.W * r(), z = st.F * ((G - st.cy) / (sy - st.cy) - 1), x = st.wx(sx, z);
      if(kindOf(x, z) !== V || !own(x, z, big) || !free(sx, sy, w * u, h * u, big ? u * .04 : -u * .02)) continue; if(put(what, x, z, u * st.k(z), i)) got++; }
    /* and all along the road he comes by: first what grew where he was, and then what grows here */
    const extra = [...new Set([...V.more, ...OLD.more].map(m => m[0]))].map(w => [w, w === "leaves" ? 40 : 4]);
    if(pan) for(const [what, n] of [["tree", 11], ["bush", 9], ["bloom", 34], ["tuft", 70], ...extra]) for(let i = 0, got = 0; i < 420 && got < n; i++){
      const big = !small.includes(what), sy = st.H * (what === "tree" || what === "house" ? .19 + r() * .62 : .19 + r() * .84), z = st.F * ((G - st.cy) / (sy - st.cy) - 1), x = st.wx(-st.W * .03, z) - r() * (pan + st.W * .2);
      if(extra.some(e => e[0] === what) && !kindOf(x, z).more.some(m => m[0] === what)) continue;
      if(big && sy > st.H * .9 || !own(x, z, big) || gone.some(p => Math.abs(x - p.X) < p.S * (big ? .85 : .5) && z > p.z - p.S * 1.4 && z < p.z + p.S * .5) || big && keep.some(p => p.r && Math.abs(x - st.wx(p.r.x + p.r.w / 2, z)) < p.r.w * (p.slot === "back" ? 1 : .7) * st.k(z) && sy > p.r.y && sy < p.r.b + (p.slot === "back" ? p.r.h * .6 : 30))) continue;
      if(put(what, x, z, u * (.82 + r() * .4) * (what === "tree" ? .86 : 1) * st.k(z), i)) got++; }
    /* along the top, where the meadow goes over the hill */
    for(let i = pan ? -9 : 0; i < 9; i++){ const z = far * (.95 + r() * .04); put("tree", st.cx + ((i + r() * .6) / 8.4 - .5) * st.W * st.k(z) * 1.1, z, u * (.26 + r() * .12) * st.k(z), i + 9, false); }
  }
  /* The bridge. Once, when reading begins: on the way there the road goes over a stream */
  const brook = z => home.at[0] - pan * .52 + Math.sin(z * .004 + 1) * home.W * .35;
  function stream(){
    const o = [], n = 30, half = home.W * .95, from = -st.F * .35, long = far * .96 - from, q = i => { const z = from + long * (i / n) ** 1.6, w = half * (1 + .12 * Math.sin(i * 1.7)); return [[brook(z) - w, 0, z], [brook(z) + w, 0, z]]; };
    for(const [name, more, y] of [["land-bank", 1.16, -2.4], ["land-brook", 1, -3.2]]){ o.length = 0; for(let i = 0; i < n; i++){ const a = q(i), b = q(i + 1); for(const v of [a[0], a[1], b[1], a[0], b[1], b[0]]){ const c = brook(v[2]); o.push(c + (v[0] - c) * more, G + y, v[2], 0, -1, 0); } } const all = [...o]; st.remesh(name, () => all); }
  }
  function bridge(){
    if(!way.bridge || !pan || !track) return; const w = home.W, Q = rgb("#c98f4e"), wide = w * .46;
    st.put(st.mesh("land-bank"), M.at(), rgb("#cdb98a"), { kind: 14, gloss: 0, cast: false }); st.put(st.mesh("land-brook"), M.at(), rgb("#4bb6e0"), { kind: 4, gloss: .9, cast: false });
    for(let s = 0, i = 0; s < track.all; s += w * .17, i++){ const [x, z] = along(track, s), d = x - brook(z); if(Math.abs(d) > w * 1.22) continue; const [x1, z1] = along(track, Math.min(track.all, s + w * .1)), t = chain(M.at(x, G - 4, z), M.ry(Math.atan2(z - z1, x1 - x)));
      st.put(m("box"), chain(t, M.at(0, -1, 0, w * .155, w * .05, wide * 2)), mix(Q, [1, .9, .7], (i % 3) * .12), { gloss: .1 });
      for(const e of [-1, 1]){ if(i % 3 === 0){ st.put(m("box"), chain(t, M.at(0, -w * .17, e * wide, w * .06, w * .36, w * .06)), WOOD, { gloss: .1 }); st.put(m("dot"), chain(t, M.at(0, -w * .37, e * wide, w * .05)), BRASS, { gloss: .6 }); } st.put(m("box"), chain(t, M.at(0, -w * .27, e * wide, w * .19, w * .045, w * .045)), mix(Q, [1, 1, 1], .2), { gloss: .1 }); } }
  }
  /* the word slide, small: where it goes, from its top on the left to its foot on the right */
  const CHUTE = u => [-.33 + u * .70, -.66 + .52 * (.3 * u + .7 * (1 - Math.cos(Math.PI * u)) / 2)];
  /* ---------- the places. B is where it stands, one wide ---------- */
  const PLACE = {
    picnic(p, B, on, s){
      const C = [WHITE, mix(rgb("#e2574c"), [1, 1, 1], .52), rgb("#e2574c")]; for(let i = 0; i < 8; i++) for(let j = 0; j < 6; j++) on(T.m("tile"), M.at((i - 3.5) * .118, -.012, (j - 2.5) * .118 - .03, .1182, .014, .1182), C[i % 2 + j % 2], { gloss: .02, cast: false });
      const b = chain(M.at(.15, -.018, .06), M.ry(.15), M.at(0, 0, 0, .56)), q = (n, t, c, o) => on(n, chain(b, t), c, o); T.basket(q, 0); T.grip(q, 0);
      for(const [x, y, z, k, c] of [[.07, -.285, .03, .062, "#e2483b"], [.20, -.300, .07, .070, "#7cc04a"], [.14, -.290, -.02, .055, "#f3a22c"]]){ on(m("ball"), M.at(x, y, z, k), rgb(c), { gloss: .7 }); on(m("box"), M.at(x, y - k, z, .008, .028, .008), WOOD); }
      on(m("ball"), M.at(-.02, -.055, -.26, .050), rgb("#e2483b"), { gloss: .7 }); on(m("box"), M.at(-.02, -.108, -.26, .008, .028, .008), WOOD);
      /* a butterfly that can't decide */
      const a = st.calm ? 1 : st.t * .8, f = chain(M.at(.10 + Math.cos(a) * .30, -.62 + Math.sin(a * 1.7) * .07, Math.sin(a) * .16), M.ry(-a)); for(const e of [-1, 1]) on(m("ball"), chain(f, M.rx(e * (.5 + wave(17) * .6)), M.at(0, 0, e * .034, .030, .006, .034)), rgb("#8f74d8"), { gloss: .3 }); on(m("ball"), chain(f, M.at(0, 0, 0, .030, .008, .008)), DARK);
      who_(-.33, 0, -.16, .36);
    },
    robot(p, B, on, s){
      const k = .82, beat = st.calm ? 0 : st.t % 5, lit = [beat > .4 && beat < 1.1 ? 1 : 0, beat > 1.3 && beat < 2.2 ? 1 : 0]; p.lit = (p.lit || [0, 0]).map((v, i) => v + (lit[i] - v) * Math.min(1, (st.dt || 0) * 12)); p.join = (p.join || 0) + ((beat > 2.6 && beat < 4.6 ? 1 : 0) - (p.join || 0)) * Math.min(1, (st.dt || 0) * 9); p.arm = (p.arm || 0) + ((p.q > .1 || beat > 2.7 && beat < 3.9 ? 1 : 0) - (p.arm || 0)) * Math.min(1, (st.dt || 0) * 8);
      T.robot((n, t, c, o) => on(n, chain(M.at(.10, 0, .04), M.ry(.10), M.at(0, 0, 0, k), t), c, o), { lit: p.lit, join: p.join, arm: p.arm, look: wave(.7), wink: st.t % 4.7 < .13 && !st.calm ? 1 : 0, talk: Math.max(...lit) * (.5 + wave(20) * .5) });
      who_(-.33, 0, -.18, .34);
    },
    slide(p, B, on, s){
      const A = rgb("#e2574c"), Q = rgb("#ffc93a"), D = .115, O = { gloss: .55 }, N = 16, pts = [[-.47, -.66], ...Array.from({ length: N + 1 }, (_, i) => CHUTE(i / N)), [.47, -.135]];
      for(let i = 0; i < pts.length - 1; i++){ const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = chain(M.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .08), M.rz(Math.atan2(b[1] - a[1], b[0] - a[0]))); on(m("box"), chain(t, M.at(0, 0, 0, l * 1.18, .022, D * 2)), mix(A, [1, 1, 1], .30), O); for(const e of [-1, 1]) on(m("box"), chain(t, M.at(0, -.026, e * D, l * 1.18, .075, .020)), A, O); }
      for(const [x, h] of [[-.45, .64], [-.02, .40], [.45, .12]]) for(const e of [-1, 1]) on(T.m("pin"), M.at(x, 0, .08 + e * D * .9, .017, h, .017), Q, O);
      for(let i = 1; i < 7; i++) on(T.m("pin"), chain(M.at(-.45, -i * .092, .08 + D * .9), M.rx(-H2), M.at(0, 0, 0, .013, D * 1.8, .013)), mix(Q, [1, 1, 1], .25), O);
      /* a ball goes down, again and again */
      const g = st.calm ? .5 : (st.t * .42 + .3) % 1.5, u = clamp(g, 0, 1); if(g < 1.25){ const [x, y] = CHUTE(u * u * (3 - 2 * u)); on(m("ball"), M.at(x + Math.max(0, g - 1) * .5, y - .062, .08, .050 * Math.min(1, g * 9)), rgb("#4aa3df"), { gloss: .8 }); }
      who_(-.16, 0, -.24, .36);
    },
    mail(p, B, on, s){
      const h = chain(M.at(.17, 0, .22), M.at(0, 0, 0, .62)); T.house((n, t, c, o) => on(n, chain(h, t), c, o), { wall: "#e3f1fb", roof: "#4f83c4", leaf: "#e8a33a", door: 0 });
      const T0 = st.t % 5.5, up = st.calm || T0 < 3 ? 1 : 0; p.flag = (p.flag === undefined ? 1 : p.flag) + (up - (p.flag || 0)) * Math.min(1, (st.dt || 0) * 7);
      const b = chain(M.at(.02, 0, -.14), M.ry(.40), M.at(0, 0, 0, .82)); T.mailbox((n, t, c, o) => on(n, chain(b, t), c, o), p.flag);
      T.envelope(on, M.at(.32, -.115, -.27), .30, .19, .018); for(let i = 0; i < 3; i++) on(m("box"), M.at(.265 + i * .040, -.095, -.282, .026, .026, .004), rgb("#5b7898"), { cast: false });
      who_(-.32, 0, -.20, .35);
    },
    wagons(p, B, on, s){
      const q = .335 / 112, z = -.06, jog = st.calm ? 0 : Math.abs(Math.sin(st.t * 9)) * .004, way_ = st.calm ? 0 : Math.sin(st.t * .8) * .035, spin = -way_ / (15 * q);
      for(const e of [-1, 1]) on(m("box"), M.at(0, -.022, z + e * .070, 1.06, .012, .012), IRON, { gloss: .7 }); for(let i = 0; i < 11; i++) on(m("box"), M.at((i - 5) * .100, -.010, z, .034, .016, .215), WOOD, { gloss: .04 });
      /* the engine, and two wagons: one letter is on, and there is a place for the next */
      const car = (x, turn = 0) => chain(M.at(x + way_, -.028 - jog, z), M.ry(turn), M.at(0, 0, 0, q)); loco(on, car(-.335, Math.PI), spin);
      if(!st.calm) for(let i = 0; i < 4; i++){ const g = (st.t * .5 + i / 4) % 1; puff(-.425 + way_ + g * .10, -.33 - g * .24, z, .022 + g * .045, WHITE, .8 * (1 - g), 0); }
      [[.02, "#ff9a5c"], [.345, "#7fc8ee"]].forEach(([x, c], i) => { const t = car(x); on(m("soft"), chain(t, M.at(0, -31, 0, 98, 12, 58)), rgb(c), { gloss: .5 }); on(m("box"), chain(t, M.at(0, -21, 0, 112, 6, 22)), DARK); for(const e of [-23, 23]) for(const a of [-28, 28]) wheel(on, t, a, 13, e, spin); });
      for(const [d, b] of [[-.070, .5], [0, 0], [.070, .5]]) on(m("dot"), M.at(.345 + way_ + d, -.175 - (st.calm ? 0 : Math.abs(Math.sin(st.t * 3 + b)) * .028), z, .017), rgb("#ffd44d"), { glow: .7, gloss: .5, cast: false });
      /* the signal, up when it may go */
      on(T.m("pin"), M.at(.20, 0, .20, .016, .62, .016), WHITE, { gloss: .4 }); on(m("dot"), M.at(.20, -.635, .20, .026), RED, { gloss: .5 }); p.arm = (p.arm || 0) + ((p.q > .1 || !st.calm && st.t % 6 > 3 ? 1 : 0) - (p.arm || 0)) * Math.min(1, (st.dt || 0) * 7); { const t = chain(M.at(.20, -.56, .17), M.rz(-.62 * p.arm)); on(m("box"), chain(t, M.at(.105, 0, 0, .19, .052, .014)), RED, { gloss: .5 }); on(m("box"), chain(t, M.at(.150, 0, -.004, .030, .054, .014)), WHITE, { gloss: .5 }); }
      who_(.02 + way_, -.128 - jog, z - .01, .30, { on: null });
    },
    book(p, B, on, s){
      const C = [WHITE, mix(rgb("#8f74d8"), [1, 1, 1], .55), rgb("#8f74d8")]; for(let i = 0; i < 8; i++) for(let j = 0; j < 5; j++) on(T.m("tile"), M.at((i - 3.5) * .118, -.012, (j - 2) * .118 - .05, .1182, .014, .1182), C[i % 2 + j % 2], { gloss: .02, cast: false });
      /* a book as big as he is, leaning back a little, and a page of it that goes over by itself */
      const k = .98, t = chain(M.at(.13, -.245, .02), M.ry(.10), M.rx(.98)), O = { gloss: .12 }, PAGE = rgb("#fffaf0"), half = (e, a, y = 0) => chain(t, M.rz(a), M.at(e * .155 * k, y, 0));
      on(m("soft"), M.at(.13, -.075, .15, .34, .16, .16), rgb("#c98f4e"), { gloss: .1 });
      for(const e of [-1, 1]){ const h = half(e, e * .10, 0); on(m("box"), chain(h, M.at(0, .016, 0, .325 * k, .014, .44 * k)), RED, { gloss: .5 }); on(m("box"), chain(h, M.at(0, -.004, 0, .295 * k, .030, .405 * k)), PAGE, O); }
      const L = half(-1, -.10), R = half(1, .10), ink = rgb("#5b4a38"), flat = (h, x, z, w, d, c, y = -.0205) => on(m("box"), chain(h, M.at(x * k, y, z * k, w * k, .004, d * k)), c, { cast: false, gloss: .05 });
      /* way: 1 the picture faces up, -1 it is on the back of the page that goes over */
      const scene = (h, w) => { flat(h, 0, .03, .24, .25, rgb("#8fd6f5"), -.0205 * w); flat(h, 0, -.055, .24, .08, rgb("#7cc06f"), -.0225 * w); on(m("dot"), chain(h, M.at(.02 * k * w, -.021 * w, .075 * k, .050 * k, .010, .050 * k)), rgb("#ffc93a"), { glow: .35, cast: false }); };
      const lines = h => { for(const [z, a, b] of [[.095, .13, .07], [.025, .07, .13], [-.045, .10, .06]]){ flat(h, -.115 + a / 2, z, a, .026, ink); flat(h, .115 - b / 2, z, b, .026, ink); } };
      scene(L, 1); lines(R);
      const g = st.calm ? 0 : clamp((st.t % 6 - 3.6) / 1.2, 0, 1), e = g * g * (3 - 2 * g); if(g > 0 && g < 1){ const h = chain(t, M.rz(.10 - (Math.PI + .20) * e), M.at(.155 * k, -.026 * Math.cos(Math.PI * e), 0)); on(m("box"), chain(h, M.at(0, 0, 0, .292 * k, .034, .400 * k)), PAGE, { gloss: .1 }); if(e > .4) scene(h, -1); if(e < .6) lines(h); }
      who_(-.33, 0, -.24, .36);
    },
    pop(p, B, on, s){
      on(m("disc"), M.at(0, -.010, 0, .455, 1, .375), rgb("#3fb4dc"), { kind: 4, gloss: .9, cast: false });
      const r = dice(9); for(let i = 0; i < 19; i++){ const a = i / 19 * 6.283 + r() * .1, k = .050 + r() * .026; on(m("rough"), chain(M.at(Math.cos(a) * .465, -.012, Math.sin(a) * .385), M.ry(r() * 6), M.at(0, 0, 0, k * 1.2, k * .85, k)), STONE[i % 3], { gloss: .15 }); }
      for(const [x, z, k, f] of [[.26, .16, .075, 1], [.10, .25, .055, 0], [.31, -.10, .050, 0]]){ on(m("disc"), M.at(x, -.022 + wave(1.1, x * 9) * .003, z, k, .4, k * .85), rgb("#5fb556"), { gloss: .3 }); if(f){ on(rail("daisy"), chain(M.at(x, -.050, z), M.rx(.3), M.at(0, 0, 0, .042)), BLOOM[1], { gloss: .2 }); on(m("dot"), M.at(x, -.056, z, .014), BRASS); } }
      /* the fish: up, over and in again */
      const T = 3.6, g = st.calm ? .35 : (st.t % T) / T * 2.4, a = clamp(g, 0, 1);
      if(g < 1){ const x = -.10 + a * .36, y = -4 * a * (1 - a) * .52, tilt = Math.atan2(-(1 - 2 * a) * 2.1, .36), f = chain(M.at(x, y - .02, -.02), M.rz(tilt * .8), M.ry(-.25), M.at(0, 0, 0, .125)), O = { gloss: .7 };
        on(m("ball"), chain(f, M.at(0, 0, 0, 1, .68, .46)), GOLD, O); on(m("ball"), chain(f, M.at(-.04, .20, 0, .76, .50, .435)), rgb("#ffd98a"), O); on(m("smile"), chain(f, M.at(.60, .06, -.40), M.ry(-.62), M.at(0, 0, 0, .17)), rgb("#9c3b1c"), { cast: false });
        on(m("dot"), chain(f, M.at(.36, .16, -.40, .10, .07, .05)), rgb("#ff9d7a")); on(m("tail"), chain(f, M.at(-.02, .12, -.40), M.rz(-.5), M.at(0, 0, 0, .34)), rgb("#ff8a2a"), O);
        on(m("tail"), chain(f, M.at(-.78, 0, 0), M.ry(wave(16) * .5), M.at(0, 0, 0, .8)), rgb("#ff8a2a"), O); on(m("tail"), chain(f, M.at(-.05, -.55, 0), M.rz(.9), M.at(0, 0, 0, .55)), rgb("#ff8a2a"), O);
        on(m("dot"), chain(f, M.at(.42, -.18, -.36, .22)), WHITE, O); on(m("dot"), chain(f, M.at(.47, -.17, -.53, .125, .14, .08)), DARK, O); }
      if(!st.calm) for(const [x, t0] of [[-.10, 0], [.26, 1]]){ const q = (g - t0) / .5; if(q > 0 && q < 1) for(let i = 0; i < 7; i++){ const b = i / 7 * 6.28; puff(x + Math.cos(b) * q * .10, -.02 - Math.sin(q * 3.14) * (.07 + (i % 3) * .035), -.02 + Math.sin(b) * q * .06, .014, [.80, .95, 1], 1 - q, 2); } }
      /* and bubbles, always */
      for(let i = 0; i < 7; i++){ const q = st.calm ? i / 7 : (st.t * .15 + i / 7) % 1, k = (.040 + (i * 37 % 5) * .010) * Math.min(1, q * 6); puff(-.18 + (i * 29 % 7) * .075 + wave(1.2, i * 2) * .02, -.05 - q * .78, .10, k, HUES[i % 4], Math.min(1, (1 - q) * 5), 1); }
      who_(-.34, 0, -.45, .36);
    },
    train(p, B, on, s){
      const R = .405, a = st.calm ? -1.1 : -st.t * .52, z1 = .92, q = .335 / 120;
      for(const k of [R - .034, R + .034]) on(m("ring"), M.at(0, -.022, 0, k, .5, k * z1), IRON, { gloss: .7 });
      on(m("disc"), M.at(0, -.004, 0, R + .085, 1, (R + .085) * z1), rgb("#c9bfae"), { kind: 14, gloss: .02, cast: false }); on(m("disc"), M.at(0, -.007, 0, R - .085, 1, (R - .085) * z1), rgb("#84c866"), { kind: 14, gloss: .02, cast: false });
      for(let i = 0; i < 26; i++){ const b = i / 26 * 6.283; on(m("box"), chain(M.at(Math.cos(b) * R, -.010, Math.sin(b) * R * z1), M.ry(-b), M.at(0, 0, 0, .125, .016, .030)), WOOD, { gloss: .04 }); }
      /* round and round, behind him and in front */
      const car = (b, draw) => draw(chain(M.at(Math.cos(b) * R, -.026, Math.sin(b) * R * z1), M.ry(Math.atan2(Math.cos(b) * z1, Math.sin(b))), M.at(0, 0, 0, q)));
      car(a, t => {
        loco(on, t, -a * 26);
      });
      [["#3d7fa8", .80], ["#5aa855", 1.47]].forEach(([c, d], i) => car(a + d, t => truck(on, t, rgb(c), i, -a * 26)));
      /* the steam stays where it was made, and the train goes on */
      if(!st.calm) for(let i = 0; i < 7; i++){ const g = ((st.t * 1.5 + i) % 7) / 7, b = a + g * 7 / 1.5 * .52 * .55, h = Math.atan2(Math.cos(b) * z1, Math.sin(b)); puff(Math.cos(b) * R + Math.cos(h) * .083, -.33 - g * .34, Math.sin(b) * R * z1 - Math.sin(h) * .083, .026 + g * .058, [1, 1, 1], .85 * (1 - g), 0); }
      /* a little station: he waits under its roof, high enough to be seen over the train */
      on(m("soft"), M.at(0, -.055, .06, .40, .11, .22), rgb("#d9a866"), { kind: 3, a: 1, b: 1.2, gloss: .06 }); on(m("soft"), M.at(0, -.112, .06, .43, .024, .25), rgb("#fff3dc"), { gloss: .1 });
      for(const x of [-.235, .235]){ on(m("box"), M.at(x, -.37, .15, .026, .52, .026), rgb("#3f8f86"), { gloss: .4 }); on(m("dot"), M.at(x, -.13, .15, .030, .018, .030), rgb("#3f8f86"), { gloss: .4 }); }
      for(let i = 0; i < 7; i++) on(m("soft"), chain(M.at((i - 3) * .092, -.655, .07), M.rx(.42), M.at(0, 0, 0, .092, .030, .34)), i % 2 ? WHITE : rgb("#3f9d92"), { gloss: .3 });
      on(m("soft"), M.at(0, -.732, .225, .67, .034, .045), rgb("#2f7f76"), { gloss: .4 });
      /* and its clock */
      const c = M.at(0, -.820, .20); on(rail("disc"), chain(c, M.rx(H2), M.at(0, 0, 0, .092)), rgb("#2f7f76"), { gloss: .5 }); on(m("ball"), chain(c, M.at(0, 0, -.012, .074, .074, .022)), WHITE, { gloss: .5, glow: .15 });
      for(const [a, l] of [[.5, .046], [-1.0, .034]]) on(m("box"), chain(c, M.rz(a), M.at(0, -l / 2, -.038, .011, l, .008)), DARK, { cast: false });
      who_(0, -.122, .02, .35, { on: null });
    },
    wash(p, B, on, s){
      const O = { gloss: .50 }, z1 = .70, pink = rgb("#f7a9c4");
      for(const [x, z] of [[-.235, -.150], [.235, -.150], [-.235, .150], [.235, .150]]) on(m("ball"), M.at(x, -.050, z, .048, .055, .048), BRASS, { gloss: .8 });
      on(m("tub"), M.at(0, -.035, 0, 1, 1, z1), pink, O); on(m("ring"), M.at(0, -.42, 0, .475, 1.5, .475 * z1), WHITE, O);
      on(m("disc"), M.at(0, -.365, 0, .425, 1, .425 * z1), rgb("#66c8ec"), { kind: 4, gloss: .9, cast: false });
      const r = dice(23); for(let i = 0; i < 70; i++){ const a = r() * 6.283, d = i < 52 ? .78 + r() * .18 : Math.sqrt(r()) * .8, front = Math.sin(a) < -.2 && Math.abs(Math.cos(a) * d * .425 + .07) < .24, k = (.028 + r() * .034) * (front ? .62 : 1); on(m("dot"), M.at(Math.cos(a) * d * .425, -.385 + wave(1.3, i) * .004 - r() * .020, Math.sin(a) * d * .425 * z1, k), [.92, .96, .99], { gloss: .3, glow: .2 }); }
      /* a shower that is never quite off */
      on(m("pipe"), M.at(.06, 0, .24), rgb("#d5dde2"), { gloss: .9 }); on(m("rose"), chain(M.at(.15, -.87, .24), M.rx(.25)), rgb("#d5dde2"), { gloss: .9 });
      if(!st.calm) for(let i = 0; i < 16; i++){ const g = (st.t * 1.5 + i * .618) % 1; puff(.15 + ((i * 7 % 11) / 11 - .5) * .15, -.84 + g * .44, .22 + ((i * 5 % 7) / 7 - .5) * .05, .008, rgb("#8fd3f2"), .9, 2, 2.4); }
      const d = chain(M.at(.27 + wave(.6) * .02, -.44 + wave(1.5) * .006, -.13), M.rz(wave(1.1) * .07), M.ry(-.45), M.at(0, 0, 0, .085)), Y = rgb("#ffd23a");
      on(m("ball"), chain(d, M.at(-.1, .35, 0, 1, .64, .72)), Y, O); on(m("ball"), chain(d, M.at(.42, -.42, 0, .56)), Y, O); on(m("dot"), chain(d, M.at(-.85, .05, 0, .34, .24, .30)), Y, O); on(m("dot"), chain(d, M.at(1.0, -.32, 0, .30, .13, .24)), rgb("#f2822b"), O); for(const e of [-1, 1]) on(m("dot"), chain(d, M.at(.72, -.56, e * .34, .10)), DARK, O);
      for(let i = 0; i < 5; i++){ const q = st.calm ? i / 5 : (st.t * .13 + i / 5) % 1; puff(-.36 + i * .17 + wave(1, i) * .02, -.46 - q * .46, -.1, .024 + (i % 3) * .010, HUES[i % 4], Math.min(1, (1 - q) * 4), 1); }
      who_(-.07, -.318, .02, .40, { on: null });
      for(let i = 0; i < 11; i++){ const k = .017 + (i * 7 % 5) * .0035; on(m("dot"), M.at(-.07 + (i / 10 - .5) * .34, -.375 + wave(1.3, i) * .003, -.015 - (i * 3 % 4) * .010, k), [.92, .96, .99], { gloss: .3, glow: .2 }); }
    },
    peek(p, B, on, s){
      const wall = rgb("#fbf0dc"), roof = rgb("#d2604a"), front = -.25;
      on(m("box"), M.at(0, -.265, .02, .84, .53, .54), wall, { gloss: .03 }); on(m("box"), M.at(0, -.025, .02, .88, .06, .58), rgb("#c8b9a0"), { gloss: .03 });
      on(rail("gable"), chain(M.at(0, -.50, .02), M.ry(H2), M.at(0, 0, 0, .36, .33, .47)), rgb("#b34d3a"), { gloss: .05 });
      /* tiles, row over row */
      const lean = Math.atan2(.33, .36); for(let j = 0; j < 5; j++) for(let i = 0; i < 9 - j % 2; i++){ const f = (j + .42) / 5; on(m("soft"), chain(M.at((i - (8 - j % 2) / 2) * .108, -.512 - f * .33, .02 - .36 * (1 - f) - .008), M.rx(lean), M.at(0, 0, 0, .104, .030, .122)), mix(roof, [1, .75, .55], ((i * 5 + j * 3) % 4) * .06), { gloss: .15 }); }
      on(m("soft"), M.at(0, -.835, .02, .99, .040, .07), mix(roof, [1, 1, 1], .10), { gloss: .2 });
      on(m("box"), M.at(.27, -.81, .10, .12, .32, .12), rgb("#b98a6a")); on(m("box"), M.at(.27, -.98, .10, .15, .035, .15), WHITE);
      if(!st.calm) for(let i = 0; i < 4; i++){ const g = (st.t * .2 + i / 4) % 1; puff(.27 + g * .10, -1.0 - g * .16, .10, .020 + g * .040, [1, 1, 1], .6 * (1 - g), 0); }
      for(const x of [-.30, .30]){ on(m("box"), M.at(x, -.31, front - .004, .175, .175, .022), WHITE); on(m("box"), M.at(x, -.31, front - .012, .135, .135, .014), rgb("#ffe08a"), { gloss: .6, glow: .55 }); on(m("box"), M.at(x, -.31, front - .021, .135, .014, .010), WHITE); on(m("box"), M.at(x, -.31, front - .021, .014, .135, .010), WHITE);
        on(m("box"), M.at(x, -.205, front - .035, .19, .045, .055), rgb("#a9763d")); for(let i = 0; i < 4; i++) on(m("dot"), M.at(x - .066 + i * .044, -.240, front - .04, .021), BLOOM[(i + (x > 0)) % 3], { gloss: .2 }); }
      on(m("hole"), M.at(0, 0, front - .008), rgb("#ffd98f"), { glow: .55, cast: false }); on(m("arch"), M.at(0, 0, front - .010), WHITE, { gloss: .3 });
      /* somebody opens the door, has a look, and shuts it again */
      const t = st.t % 6.2, open = Math.max(p.q > .02 ? 1 : 0, st.calm ? 1 : clamp((t - 1) * 2.2, 0, 1) * clamp((5.4 - t) * 2.2, 0, 1)); p.door = (p.door || 0) + (open - (p.door || 0)) * (st.dt ? Math.min(1, st.dt * 9) : 1);
      const e = p.door, d = chain(M.at(-ARCH[0] / 2, 0, front - .022), M.ry(1.80 * e));
      on(m("leaf"), d, rgb("#3b86b8"), { gloss: .4 }); on(m("dot"), chain(d, M.at(ARCH[0] * .84, -.19, -.032, .017)), BRASS, { gloss: .8 }); on(m("pane"), chain(d, M.at(ARCH[0] / 2, -.24, -.016)), rgb("#fff3cf"), { gloss: .7, glow: .4 });
      for(const [x, k] of [[-.44, .085], [.40, .11]]) on(m("lump"), M.at(x, -.05, front - .07, k, k * .8, k * .8), GREEN[0], { kind: 5, gloss: .05 });
      on(m("soft"), M.at(0, -.010, front - .09, .30, .03, .15), STONE[0], { gloss: .1 });
      if(e > .12) who_(0, -.034, front - .020, .285, { on: null, thick: 5 });
    },
    plow(p, B, on, s){
      const O = { gloss: .10 }, r = dice(31), N = n => st.mesh("snow_" + n, PLOW[n]);
      /* a patch of winter, deep and soft */
      on(m("ball"), M.at(0, .030, 0, .50, .125, .43), WHITE, O); for(let i = 0; i < 18; i++){ const a = i / 18 * 6.283 + r() * .2, k = .070 + r() * .050; on(m("ball"), M.at(Math.cos(a) * .44, .004, Math.sin(a) * .37, k * 1.3, k * .62, k), WHITE, O); }
      for(const [x, z, h] of [[-.05, .25, .56], [-.23, .19, .42]]){ on(N("stick"), M.at(x, -.06, z, .026, .14, .026), rgb("#8a6040")); for(const [y, w, t] of [[.12, .30, .38], [.34, .24, .34], [.56, .17, .32]]){ on(N("cone"), M.at(x, -.05 - y * h, z, w * h, t * h * 1.4, w * h), rgb("#4c9a7d"), { gloss: .05 }); on(N("cone"), M.at(x, -.05 - (y + t * .45) * h, z, w * h * .72, t * h, w * h * .72), WHITE, O); } }
      /* the snowman he is going to build */
      const X = .27, Z = .17; for(const [y, k] of [[.20, .165], [.44, .120], [.61, .088]]) on(m("ball"), M.at(X, -y, Z, k), WHITE, { gloss: .12 });
      for(const e of [-1, 1]) on(m("dot"), M.at(X + e * .032, -.63, Z - .082, .014), DARK, { gloss: .6 }); on(N("cone"), chain(M.at(X, -.60, Z - .080), M.rx(H2 * .92), M.at(0, 0, 0, .020, .095, .020)), rgb("#f0862b"));
      on(N("wheel"), M.at(X, -.535, Z, .098, .05, .098), RED, O); on(N("wheel"), M.at(X, -.675, Z, .087, .035, .087), rgb("#2f86c9"), O); on(m("ball"), M.at(X, -.69, Z, .073, .066, .073), rgb("#2f86c9"), O); on(m("dot"), M.at(X, -.765, Z, .026), WHITE, O);
      /* the plow, at work: forwards, and back for another go */
      const g = st.calm ? .3 : st.t * .9, go = Math.sin(g), down = Math.cos(g) > 0, q = .335, t = chain(M.at(-.05 + go * .085, -.105, -.17 - go * .040), M.ry(.42), M.rz(-.02), M.at(0, 0, 0, q)); p.arm = (p.arm || 0) + ((down ? 0 : 1) - (p.arm || 0)) * Math.min(1, (st.dt || 0) * 5);
      plowTruck((n, a, c, o) => on(N(n), chain(t, a), c, o), go * 26, p.arm, .5 + wave(7) * .5);
      for(let i = 0; i < 9; i++){ const k = .038 + r() * .030; on(m("ball"), M.at(.29 + r() * .11 + go * .012, -.075 - r() * .035, -.38 + i * .034, k), WHITE, O); }
      if(down && !st.calm) for(let i = 0; i < 6; i++){ const a = (st.t * 1.6 + i / 6) % 1; puff(.27 + a * .14, -.13 - a * (1 - a) * .5, -.36 + i * .05, .018 * (1 - a * .5), WHITE, .9, 2); }
      who_(-.35, -.050, -.22, .34);
    },
    party(p, B, on, s){
      on(cake("stick"), M.at(0, -.02, 0, .30, .10, .28), rgb("#9fb8c8")); on(m("cloth"), M.at(0, .10 - .055, 0, 1, 1.25, .90), rgb("#bfe6f5"), { kind: 0, gloss: .06 });
      const top = -.335; on(cake("plate"), M.at(.05, top - .035, .03, .285, .11, .285), WHITE, { gloss: .85 });
      const tier = (y, r, h, c) => { for(let i = 0; i < 5; i++){ const t = chain(M.at(.05, y, .03), M.ry(i * Math.PI * .4), M.at(0, 0, 0, r, h, r)); on(cake("coat"), t, rgb(c), { gloss: .25 }); on(cake("glaze"), t, [1, .965, .90], { gloss: .4 }); } };
      tier(top - .035, .265, .155, "#f58bb0"); tier(top - .205, .175, .130, "#ffd75a");
      for(let i = 0; i < 10; i++){ const b = i / 10 * 6.283; on(m("dot"), M.at(.05 + Math.cos(b) * .225, top - .208, .03 + Math.sin(b) * .225, .020), RED, { gloss: .8 }); }
      ["#5aa9e6", "#ef6f8a", "#7cc06f"].forEach((c, i) => { const x = .05 + (i - 1) * .085, y = top - .345, z = .03 + (i === 1 ? -.05 : .02); on(cake("stick"), M.at(x, y, z, .013, .085, .013), rgb(c), { gloss: .4 }); const f = 1 + wave(11, i * 2) * .10; on(cake("flame"), M.at(x, y - .108, z, .030, .030 * f, .030), rgb("#ffc21f"), { glow: 1, cast: false }); puff(x, y - .115, z - .01, .075 * f, [1, .85, .35], .55, 3); });
      [["#4aa3df", -.33, -.86, .20], ["#5dbb63", .40, -.80, .16], ["#ffd23f", -.17, -.95, .26]].forEach(([c, x, y, z], i) => { const bx = x + wave(.9, i * 2) * .015, by = y + wave(1.2, i) * .012, k = .088; on(cake("balloon"), M.at(bx, by, z, k), rgb(c), { gloss: .9 }); on(cake("knot"), M.at(bx, by + k * 1.16, z, k * .16), rgb(c)); on(cake("tail"), M.at(bx, by + k * 1.2, z, (-by - k * 1.2) * .9, -by - k * 1.2, .5), WHITE, { glow: .3 }); });
      who_(-.33, 0, -.40, .33);
      if(p.svg || p.slot !== "past"){ const h = chain(M.at(-.327, -.355 - (p.up || 0), -.385), M.rz(-.08)); on(cake("hat"), chain(h, M.at(0, 0, 0, .125, .150, .125)), rgb("#ffd23f"), { gloss: .4 }); on(m("dot"), chain(h, M.at(0, -.152, 0, .021)), RED, { gloss: .4 }); for(const [a, b, c] of [[-.018, -.035, "#4aa3df"], [.020, -.050, "#ef5d6c"], [-.004, -.085, "#5dbb63"]]) on(m("dot"), chain(h, M.at(a, b, -.0625 * (1 + b / .15) , .011, .011, .005)), rgb(c)); }
    }
  };
  /* ---------- the sheep, and where it goes ---------- */
  /* where it comes down in each of them, in the same measure as PLACE */
  const LAND = {
    pop: () => [.02, .11, -.05], train: () => { const b = (st.calm ? -1.1 : -st.t * .52) + .80; return [Math.cos(b) * .405, -.155, Math.sin(b) * .405 * .92]; },
    wash: () => [.20, -.235, -.10], peek: () => [.03, -.03, -.38], party: () => [.17, -.01, -.47], plow: () => [.30, -.09, -.34],
    picnic: () => [.15, -.20, .05], robot: () => [.38, -.01, -.36], mail: () => [.02, -.70, -.14], wagons: () => [.345, -.135, -.06], book: () => [.13, -.02, -.36],
    /* all the way down */
    slide: () => { const u = jump ? clamp((((performance.now() - jump.t0) / 1000 - CROUCH - AIR) / SHOW), 0, 1) : 0, [x, y] = CHUTE(u); return [x, y - .01, .08]; }
  };
  /* and what happens when it does: q runs from 0 to 1 */
  const drops = (n, x, y, z, q, wide, high, size, col, how) => { for(let i = 0; i < n; i++){ const a = i / n * 6.283 + (i % 3) * .2, v = .6 + (i * 7 % 5) * .12; puff(x + Math.cos(a) * q * wide * v, y - 4 * q * (1 - q * .93) * high * v, z + Math.sin(a) * q * wide * .7 * v, size * (.7 + (i * 5 % 4) * .2), typeof col === "function" ? col(i) : col, Math.min(1, (1 - q) * 3), how); } };
  const HIT = {
    pop(q, on){ drops(26, .02, -.03, -.03, q, .42, .46, .030, [.72, .92, 1], 2); drops(14, .02, -.02, -.03, Math.min(1, q * 1.3), .26, .66, .022, [.93, .99, 1], 2); for(const d of [0, .25]) if(q > d) on(m("ring"), M.at(.02, -.030, -.03, .10 + (q - d) * .42, .7, (.10 + (q - d) * .42) * .8), [.90, .98, 1], { glow: .4, cast: false }); },
    wash(q){ drops(20, .17, -.40, -.02, q, .40, .34, .038, i => HUES[i % 4], 1); drops(18, .17, -.40, -.02, q, .34, .42, .026, [.72, .92, 1], 2); },
    train(q){ const [x, y, z] = LAND.train(); drops(12, x, y - .04, z, q, .30, .30, .050, [1, 1, 1], 0); drops(9, x, y - .04, z, q, .34, .46, .030, i => PARTY[i % 5], 3); },
    plow(q){ drops(26, .30, -.06, -.34, q, .36, .34, .046, WHITE, 0); drops(14, .30, -.06, -.34, q, .26, .48, .026, WHITE, 2); },
    picnic(q){ drops(16, .15, -.30, .05, q, .34, .44, .034, i => PARTY[i % 5], 3); drops(8, .15, -.05, -.05, q, .40, .16, .040, WHITE, 0); },
    robot(q){ drops(18, .10, -.60, -.10, q, .46, .30, .036, i => [rgb("#ffd44d"), rgb("#ff8f9f")][i % 2], 3); drops(8, .38, -.03, -.36, q, .20, .10, .036, WHITE, 0); },
    slide(q){ drops(14, CHUTE(q)[0], CHUTE(q)[1] - .05, .02, q, .20, .20, .032, i => PARTY[i % 5], 3); },
    mail(q, on){ for(let i = 0; i < 9; i++){ const a = i * 2.4, v = .6 + (i * 7 % 5) * .13; on(m("box"), chain(M.at(.02 + Math.cos(a) * q * .50 * v, -.62 - 4 * q * (1 - q * .85) * .34 * v, -.20 + Math.sin(a) * q * .30 * v), M.rz(Math.sin(q * 6 + i) * .5), M.at(0, 0, 0, .090, .058, .008)), i % 3 ? WHITE : PARTY[i % 5], { glow: .2, cast: false }); } },
    wagons(q){ drops(12, .345, -.16, -.06, q, .30, .30, .044, [1, 1, 1], 0); drops(9, .345, -.18, -.06, q, .34, .46, .030, i => PARTY[i % 5], 3); },
    book(q, on){ for(let i = 0; i < 8; i++){ const a = i * 2.4, v = .6 + (i * 7 % 5) * .13; on(m("box"), chain(M.at(.13 + Math.cos(a) * q * .50 * v, -.34 - 4 * q * (1 - q * .85) * .36 * v, -.16 + Math.sin(a) * q * .30 * v), M.rz(Math.sin(q * 6 + i) * .5), M.at(0, 0, 0, .080, .096, .005)), i % 3 ? WHITE : PARTY[i % 5], { glow: .2, cast: false }); } },
    peek(q){ drops(12, .02, -.02, -.40, q, .34, .10, .050, [1, .97, .88], 0); drops(9, .02, -.30, -.40, q, .42, .30, .042, [1, .86, .40], 3); },
    party(q, on){ for(let i = 0; i < 34; i++){ const a = i * 2.4, v = .5 + (i * 7 % 6) * .12; on(m("box"), chain(M.at(.05 + Math.cos(a) * q * .62 * v, -.62 - 4 * q * (1 - q * .85) * .42 * v, -.20 + Math.sin(a) * q * .34 * v), M.rx(q * 9 + i), M.rz(q * 7 + i), M.at(0, 0, 0, .034, .022, .006)), PARTY[i % 5], { glow: .3, cast: false }); } }
  };
  /* Off it goes. Gives back how long before the game should open, or 0 if there is nothing to wait for. */
  const CROUCH = .07, AIR = .34, SHOW = .37, HEAD = .42 /* the train's start, before the sheep goes */, GAP = 1.04 /* from the engine to the wagon */;
  function leap(game){
    const i = spots.findIndex(p => p.game === game);
    if(i < 0 || !st || st.calm || jump || !rest.length || !host.classList.contains("real")) return 0;
    const head = depart(game) ? HEAD : 0; jump = { i, t0: performance.now() + head * 1000, hit: false };
    return { hit: (head + CROUCH + AIR) * 1000, all: (head + CROUCH + AIR + SHOW) * 1000 };
  }
  function flock(at){
    const r = rest[Math.max(0, spots.findIndex(p => p.game === last))]; if(!r) return;
    const size = at[0].r.w * st.k(r.z) * (fork ? .31 : .40), t = jump ? (performance.now() - jump.t0) / 1000 : 0, left = r.x > st.W * .5;      /* it faces into the meadow */
    if(!jump || t < CROUCH){
      const beat = (st.t % 6.5), up = st.calm || beat > .9 ? 0 : Math.abs(Math.sin(beat / .45 * Math.PI)) * .16, graze = st.calm ? 0 : clamp(Math.sin(st.t * .7) * 3 - 1.6, 0, 1);
      st.touch(r.x, G - 3.5, r.z, size * .42, .30, .7); sheep(r.x, G - 4 - up * size, r.z, size, left ? 2.05 : 1.09, 0, 0, jump ? clamp(t / CROUCH, 0, 1) : 0, graze * .55 + wave(2.2) * .03); return;
    }
    const a = at[jump.i], S = a.S, [lx, ly, lz] = LAND[a.game](), X = a.X + lx * S, Y = G + ly * S, Z = a.z + lz * S, f = clamp((t - CROUCH) / AIR, 0, 1), right = X > r.x;
    if(f < 1){ const x = r.x + (X - r.x) * f, z = r.z + (Z - r.z) * f, high = S * .62 + Math.abs(Z - r.z) * .10, y = G - 4 + (Y - G) * f - 4 * f * (1 - f) * high; sheep(x, y, z, size + (S * .44 - size) * f, right ? .45 : 2.69, -(1 - 2 * f) * .55, 1); return; }
    if(!jump.hit){ jump.hit = true; spots[jump.i].v += 7; }
    const q = clamp((t - CROUCH - AIR) / SHOW, 0, 1), wet = a.game === "pop" || a.game === "wash", bob = wet ? Math.sin(q * Math.PI) * -.06 + Math.exp(-q * 7) * .16 : -Math.abs(Math.sin(q * 5)) * .10 * (1 - q);
    sheep(X, Y + bob * S, Z, S * .44, right ? .9 : 2.24, 0, 0, Math.max(0, 1 - q * 4) * (wet ? 0 : 1), 0);
  }

  let puff, who_;

  /* His own train: blue, with one open wagon, and his newest letter standing in it. It drives in
     along the road to where that splits, and waits there; when he has chosen, it sets off. */
  const BLUE = rgb("#2f86c9"), SUN = rgb("#f6b93b");
  /* how much of the ride is still to come: 1 as he sets off, 0 when he is there. The picture goes
     along with the train, so the games he has played go by, and stay behind */
  const left = () => { if(!RIDE) return 0; const g = Math.pow(clamp((age() - .25) / (RIDE - .15), 0, 1), .92); return 1 - g * g * (3 - 2 * g); };      /* he sets off gently, and stops gently */
  const where = () => stop - (pan + home.W * 1.1) * left();
  function depart(game){
    const d = doors[game]; if(!track || !home || !pal || !d) return false;
    /* what it has driven, then round to the door: he may have tapped while it was still coming */
    const s = where(), upto = track.line.filter((_, i) => track.at[i] < s), a = along(track, s), n = upto.length, back = along(track, Math.max(0, s - home.W * .5));
    const bend = curve([back, a, ...(d.mid ? [d.mid] : []), d.to]).slice(14);
    trip = { on: rails([...upto, ...bend, d.to]), from: n ? track.at[n - 1] + Math.hypot(a[0] - upto[n - 1][0], a[1] - upto[n - 1][1]) : 0, t0: performance.now() }; return true;
  }
  function friendly(){
    if(!home || !pal || !track) return; const w = home.W, k = w * 1.02 / 112, since = (performance.now() - hop.t) / 1000;
    const g = trip ? clamp((performance.now() - trip.t0) / 1150, 0, 1) : 0, line = trip ? trip.on : track, s = trip ? trip.from + (trip.on.all - trip.from) * g * g * (3 - 2 * g) : where(), moving = !st.calm && (trip ? g < 1 : s < stop - 1);
    const car = (q, draw) => { const a = along(line, q - w * .30), b = along(line, q + w * .30), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if(z < -st.F * .8) return; const jog = moving ? Math.abs(Math.sin(st.t * 17 + q)) * w * .018 : 0; draw(chain(M.at(x, G - 3 - jog, z), M.ry(Math.atan2(a[1] - b[1], b[0] - a[0])), M.at(0, 0, 0, k)), x, z, jog); st.touch(x, G - 3.5, z, w * .52, .34, .6); };
    const on = (mesh, t, c, o) => st.put(mesh, t, c, o), spin = s / (15 * k);
    car(s, (t, x, z) => { loco(on, t, spin, BLUE);
      const yaw = [t[0] / k, t[8] / k], X = x + yaw[0] * 30 * k, Z = z + yaw[1] * 30 * k, n = moving ? 7 : 3; if(!st.calm) for(let i = 0; i < n; i++){ const q = (st.t * (moving ? 1.6 : .35) + i / n) % 1; st.puff(X - (moving ? yaw[0] * q * w * .5 : -q * w * .06), G - 95 * k - q * w * .55, Z - (moving ? yaw[1] * q * w * .5 : 0), w * (.05 + q * .11), [1, 1, 1], (moving ? .8 : .5) * (1 - q), 0); } });
    car(s - w * GAP, (t, x, z, jog) => {
      on(rail("sole"), chain(t, M.at(0, -20, 0, .96, .6, .5)), DARK); on(m("box"), chain(t, M.at(0, -27, 0, 98, 8, 54)), SUN, { gloss: .5 });
      for(const e of [-1, 1]) on(m("box"), chain(t, M.at(0, -35, e * 26, 98, 14, 4)), mix(SUN, [1, 1, 1], .25), { gloss: .5 }); for(const e of [-1, 1]) on(m("box"), chain(t, M.at(e * 48, -35, 0, 4, 14, 54)), mix(SUN, [1, 1, 1], .25), { gloss: .5 });
      on(m("box"), chain(t, M.at(56, -20, 0, 22, 4, 6)), DARK); for(const e of [-23, 23]) for(const q of [-28, 28]) wheel(on, t, q, 13, e, spin);
      const idle = (st.t + 2) % 7.5, up = st.calm ? 0 : since < .5 ? Math.sin(since / .5 * Math.PI) * .42 : moving ? 0 : idle < .5 ? Math.sin(idle / .5 * Math.PI) * .10 : 0;
      stands(pal.querySelector(".friend"), x, G - 3 - jog - 31 * k - up * w, z, w * .92, { on: null }); });
  }
  /* now and then, for no reason at all, a family of ducks goes by */
  function waddle(){
    if(!way.ducks || st.calm || !home) return; const T = age() - RIDE - .6; if(T < 0 || T > 14) return;
    const [, z] = ground(st.W / 2, st.H * .985), w = Math.min(st.W, st.H) * .085 * st.k(z), x = st.wx(-st.W * .12 + st.W * T * .115, z);
    for(let i = 0; i < 4; i++){ const s = w * (i ? .58 : 1), X = x - (i ? w * (.55 + i * .62) : 0); duck(X, G - 3 - Math.abs(Math.sin(st.t * 7 + i)) * s * .08, z, s, Math.sin(st.t * 7 + i) * .10); }
  }

  return {
    leap, hop(){ hop.t = performance.now(); },
    size(s){ st = s; made = ""; },
    frame(s, dt){
      st = s; const { W, H } = st; if(!t0) t0 = performance.now(); const low = (way.late || 0) * .85, warm = (a, b) => mix(rgb(a), rgb(b), low);
      st.F = Math.hypot(W, H) * 1.5; G = H * 1.05; st.cy = G - st.F * .80; st.cx = W * .5 + (st.calm ? 0 : Math.sin(st.t * .21) * W * .035);
      const edge_ = H * .165; far = st.F * ((G - st.cy) / (edge_ - st.cy) - 1);
      const at = spots.map(p => { const a = stand(p); a.game = p.game; a.slot = p.slot; return a; }); unit = at[0].S;
      const key = [W, H, ...at.map(a => a.r.x | 0), at[0].r.w | 0].join(); if(made !== key){ const c = st.cx; st.cx = W * .5; plant(spots.map(p => ({ ...stand(p), game: p.game, slot: p.slot }))); st.cx = c; made = key; }
      /* from here on he is where the train is */
      const back = st.dx = pan * left();

      /* the sun goes down a little with every round, so the end of the day is no surprise */
      st.sky = [warm("#5db7ea", "#8fa9d8"), warm("#d9f1fb", "#ffd9b0"), warm("#eaf6f3", "#ffe3bd")]; st.room = 1; st.stars = 0; st.sun = [-.50 - low * .22, -.80 + low * .22, -.40]; st.sunC = mix([1.12, 1.0, .80], [1.20, .84, .56], low); st.skyC = mix([.50, .58, .64], [.52, .50, .58], low); st.gndC = [.36, .38, .26];
      st.fog = [...warm("#e4f4f4", "#ffe2c4"), 1]; st.fogAt = [.16 / st.F, far * .55]; st.unit = unit * .8; st.soft = 1.3; st.orb = [W * (W > H ? .60 : .56), H * (.060 + low * .055), Math.min(W, H) * (.060 + low * .014), 0]; st.orbC = warm("#ffe27a", "#ffb35c");
      const mid = far * .46; st.look = { c: [st.cx, G, mid], w: W * st.k(mid) * .62 + unit * .5, h: far * .62 + unit * .4, d: st.F * 6 };
      st.ground = { a: V.col.a, b: V.col.b, track: [-1e6, 1, 0, 0], roll: -back, sea: 0, old: edge && { a: OLD.col.a, b: OLD.col.b, edge: [...edge, W * .075] } };
      const gone_ = pan ? back / pan : 0; st.sky[0] = mix(st.sky[0], mix(rgb(SKY[way.view] || SKY.meadow), rgb(SKY[way.from] || SKY.meadow), gone_), .6 * (1 - low));

      st.put(rail("ground"), M.at(st.cx, G, -st.F * .3, st.F * 9, 1, far + st.F * .3), [1, 1, 1], { kind: 1, gloss: .02, cast: false });
      for(let i = pan ? -6 : 0; i < 7; i++){ const h = (i + 6) % 3, z = far * (1.02 + h * .10), k = st.k(z), base = st.wy(edge_ + 6, z), up = base - st.wy(H * (.128 - h * .024), z), w = W * k * (.24 + ((i + 8) * 7 % 4) * .03), X = W / 2 + (i / 6 - .5) * W * k * 1.15, C = kindOf(X, far).col.hill; st.put(m("ball"), M.at(X, base, z + w * .3, w, up, w * .3), mix(C[0], C[1], h / 2), { gloss: .02, cast: false }); }
      /* what is in the air: snow, or leaves coming down */
      if(!st.calm) for(let i = 0; i < 34; i++){ const z = (i * 37 % 34) / 34 * far * .5, k = st.k(z), q = (st.t * (.10 + (i % 5) * .012) + i * .618) % 1, sx = ((i * .381966 % 1) * 1.2 - .1) * W + Math.sin(st.t * .9 + i) * W * .02, x = st.wx(sx, z) - back, T = kindOf(x, z); if(T.fir) st.puff(x, st.wy(-H * .02, z) + (G - st.wy(-H * .02, z)) * q, z, unit * .013 * (1 + i % 3 * .3) * k, [1, 1, 1], .95 * Math.min(1, (1 - q) * 8), 3); else if(T.col.tree.length > 2 && i % 2) st.put(m("dot"), chain(M.at(x, st.wy(H * .1, z) + (G - st.wy(H * .1, z)) * q, z), M.rz(st.t * 2 + i), M.rx(st.t * 1.3 + i), M.at(0, 0, 0, unit * .021 * k, unit * .005 * k, unit * .013 * k)), T.col.tree[i % 3], { cast: false }); }
      for(const [x, y, q, v] of [[.50, .055, .16, 5], [.86, .10, .12, 3.4], [.02, .105, .11, 4]]){ const z = far * 1.6, k = Math.min(W, H * 1.2) * q * st.k(z), dx = st.calm ? 0 : ((x * W + st.t * v) % (W * 1.4)) - x * W, X = st.wx((x * W + dx + W * .2) % (W * 1.4) - W * .2, z), Y = st.wy(y * H, z); for(const [a, b, c] of [[-.36, .06, .20], [-.13, -.10, .28], [.14, -.03, .24], [.36, .08, .17], [.02, .10, .24]]) st.put(rail("cloud"), M.at(X - back + a * k, Y + b * k, z, c * k, c * k * .82, c * k * .5), [1, 1, 1], { gloss: 0, glow: .34, cast: false }); }
      st.put(st.mesh("land-edge"), M.at(), rgb("#a8955c"), { kind: 14, gloss: 0, cast: false }); st.put(st.mesh("land-path"), M.at(), rgb("#ecd39a"), { kind: 14, gloss: 0, cast: false }); bridge();
      for(const o of stuff) if(Math.abs(o.x + back - st.cx) < W * st.k(o.z) * .52 + o.s * .8) GROW[o.what](o, G, far, o.snow);
      if(end) blossom(end.at[0], G - 3, end.at[1], end.h * st.k(end.at[1]) * (way.tree || .34) * (1 + .3 * (way.late || 0)));      /* and nearer, as the day goes by */

      const show = (p, i, a) => {
        /* the game he can play again grows when he has stopped: he has just ridden away from it */
        const grown = p.born || p.slot === "back" && way.walk ? spring(age() - (way.walk ? RIDE - .4 : .3)) : 1, S = a.S * grown, down = p.el && p.el.classList.contains("down") ? 1 : 0;
        if(dt && !st.calm){ p.v += ((down - p.q) * 420 - p.v * 17) * dt; p.q += p.v * dt; } else p.q = down;      /* it gives under his finger, and springs back */
        if(S < 1) return;
        /* the new one can hardly wait: it gives a little jump of its own */
        if(dt && !st.calm && p.slot === "1" && !jump){ const n = st.t / 4.2 | 0; if(p.beat !== undefined && p.beat !== n) p.v -= 3.6; p.beat = n; }
        const sx = S * (1 + p.q * .07), sy = S * (1 - p.q * .13), B = M.at(a.X, G - 3, a.z, sx, sy, sx);
        const on = (mesh, t, c, o) => st.put(mesh, chain(B, t), c, o);
        puff = (x, y, z, r, c, al, how, tall) => st.puff(a.X + x * sx, G + y * sy, a.z + z * sx, r * S, c, al, how, tall);
        who_ = (x, y, z, w, o = {}) => { if(!p.svg) return; const beat = (st.t + i * 1.9) % 9.5, up = st.calm || o.on === null || beat > .55 ? 0 : Math.sin(beat / .55 * Math.PI) * .10; p.up = up; stands(p.svg, a.X + x * sx, G + (y - up) * sy, a.z + z * sx, w * S, { on: G - 3, ...o }); };
        st.touch(a.X, G - 3.5, a.z, S * .46, .22, .8);
        PLACE[p.game](p, B, on, S);
        const q = jump && jump.i === i ? (performance.now() - jump.t0) / 1000 - CROUCH - AIR : -1; if(q >= 0) HIT[p.game](Math.min(1, q / (SHOW + .12)), on);
      };
      spots.forEach((p, i) => show(p, i, at[i]));
      if(back > 1) for(const g of gone) if(Math.abs(g.X + back - st.cx) < W * st.k(g.z) * .5 + g.S * .7) show(g.p, 9, g);
      friendly(); waddle(); flock(at);
    }
  };
}

/* ---------- the end of the day ----------
 * The same meadow at night, and the tree up close. Everybody he has met today stands under
 * it with their eyes shut, the sheep lies down, and nothing asks him for anything. Whoever
 * he touches opens its eyes for a moment, and goes back to sleep (app.js).
 *
 * way: { tree: how tall, was: how tall it was yesterday, fresh: he has just arrived } */
export function bedtime(host, way){
  let st, t0 = 0, made = "", stuff = [];
  const { m, rail, wave, GROW, sheep, stands, blossom } = kit(() => st);
  const all = [...host.querySelectorAll(".sleeper")], ease = q => q * q * (3 - 2 * q);
  return {
    size(s){ st = s; made = ""; },
    frame(s){
      st = s; const { W, H } = st, lying = W > H; if(!t0) t0 = performance.now();
      const T = way.fresh && !st.calm ? (performance.now() - t0) / 1000 : 99, dark = ease(clamp((T - .4) / 4, 0, 1)), q = clamp((T - 1.4) / 2.4, 0, 1), grown = q >= 1 ? 1 : 1 - Math.exp(-q * 5) * Math.cos(q * 11) * (1 - q), size = way.was + (way.tree - way.was) * grown;
      st.F = Math.hypot(W, H) * 1.5; const hz = H * (lying ? .44 : .46), G = H * 1.06; st.cy = H * (lying ? .36 : .40); st.cx = W * .5 + (st.calm ? 0 : Math.sin(st.t * .16) * W * .02);
      const zAt = y => st.F * ((G - st.cy) / (y - st.cy) - 1), far = zAt(hz), dusk = (a, b) => mix(rgb(a), rgb(b), dark);
      if(made !== W + "x" + H){ made = W + "x" + H; const r = dice(23), u = Math.min(W, H * .7); stuff = []; const cx = st.cx; st.cx = W * .5;
        for(const [x, y, k] of [[.03, .56, .50], [.98, .57, .54], [.17, .52, .26], [.85, .515, .24]]){ const z = zAt(H * y); stuff.push({ what: "tree", x: st.wx(W * x, z), z, s: u * k * st.k(z), r: r(), n: r(), c: stuff.length }); }
        for(let i = 0; i < 9; i++){ const z = zAt(hz + H * (.018 + r() * .014)); stuff.push({ what: "tree", x: st.wx(W * (i + r() * .7) / 8.6, z), z, s: u * (.10 + r() * .05) * st.k(z), r: r(), n: r(), c: i }); }
        for(let i = 0; i < 46; i++){ const y = H * (.60 + r() * .42), z = zAt(y), x = W * r(); stuff.push({ what: i % 4 ? "tuft" : "bloom", x: st.wx(x, z), z, s: u * (.6 + r() * .4) * st.k(z), r: r(), n: r(), c: i }); } st.cx = cx; }
      st.sky = [dusk("#8fa9d8", "#26366f"), dusk("#ffd9b0", "#5561a3"), dusk("#ffe3bd", "#9a86b8")]; st.room = 1; st.stars = dark; st.sun = [-.45, -.80, -.42]; st.sunC = mix([1.20, .84, .56], [.36, .42, .70], dark); st.skyC = mix([.52, .50, .58], [.34, .37, .60], dark); st.gndC = mix([.36, .38, .26], [.24, .26, .38], dark);
      st.fog = [...dusk("#ffe2c4", "#7f7fb6"), 1]; st.fogAt = [.10 / st.F, far * .30]; const unit = Math.min(W, H) * .4; st.unit = unit * .8; st.soft = 1.6;
      const my = H * (lying ? .17 : .13); st.orb = [W * (lying ? .82 : .78), my + (1 - dark) * H * .3, Math.min(W, H) * .062, 0]; st.orbC = dusk("#ffb35c", "#fff6d8");
      const mid = zAt(H * .74); st.look = { c: [st.cx, G - H * .1, mid * .8], w: W * st.k(mid) * .60, h: H * .55 + mid * .4, d: st.F * 5 }; st.ground = { a: rgb("#80c763"), b: rgb("#5fae4e"), track: [-1e6, 1, 0, 0], roll: 0, sea: 0 };
      st.put(rail("ground"), M.at(st.cx, G, -st.F * .3, st.F * 9, 1, far + st.F * .3), [1, 1, 1], { kind: 1, gloss: .02, cast: false });
      for(let i = 0; i < 7; i++){ const z = far * (1.02 + (i % 3) * .10), k = st.k(z), base = st.wy(hz + 5, z), ww = W * k * (.24 + (i * 7 % 4) * .03); st.put(m("ball"), M.at(W / 2 + (i / 6 - .5) * W * k * 1.15, base, z + ww * .3, ww, H * k * (.050 + (i * 5 % 3) * .018), ww * .3), mix(rgb("#8fcb74"), rgb("#74b968"), (i % 3) / 2), { gloss: .02, cast: false }); }
      for(const o of stuff) GROW[o.what](o, G, far);
      const ty = H * (lying ? .66 : .70), tz = zAt(ty), high = Math.min(H * (lying ? .60 : .56), W * 1.05) * st.k(tz); blossom(st.wx(W * .5, tz), G - 3, tz, high * size, q < 1 && q > 0 ? Math.sin(q * 9) * (1 - q) : 0);
      if(q > 0 && q < 1) for(let i = 0; i < 22; i++){ const a = i * 2.4, e = (q * 1.6 + i * .13) % 1; st.puff(st.wx(W * .5, tz) + Math.cos(a) * high * size * (.18 + e * .26), G - high * size * (.66 + Math.sin(a) * .22 + e * .10), tz - high * .22, high * .022, [1, .88, .55], (1 - e) * .9, 3); }
      for(const el of all){ const f = el.querySelector(".friend"), r = st.rect(el), z = zAt(r.b); stands(f, st.wx(r.cx, z), G - lift(el) * r.w * st.k(z), z, r.w * st.k(z), { on: G - 3 }); }
      /* the sheep has lain down: its legs are tucked away under it */
      { const y = H * (lying ? .74 : .765), z = zAt(y), w = Math.min(W * .22, H * .15) * st.k(z), x = st.wx(W * (lying ? .33 : .17), z); st.touch(x, G - 3.5, z, w * .50, .40, .7); sheep(x, G - 4 + w * .17 + wave(1.1) * w * .006, z, w, 1.9, 0, 0, 0, .18); }
      /* fireflies */
      if(!st.calm) for(let i = 0; i < 9; i++){ const a = st.t * (.22 + i * .013) + i * 2.1, z = zAt(H * (.62 + (i % 5) * .07)); st.puff(st.wx(W * (.5 + Math.sin(a) * .46), z), G - H * (.10 + .07 * Math.sin(a * 1.7 + i)) * st.k(z), z, Math.min(W, H) * .008 * st.k(z), [1, .95, .55], dark * (.35 + .65 * Math.max(0, Math.sin(st.t * 1.6 + i * 2))), 3); }
      function lift(el){ const t = (performance.now() - (el.hopped || -9e9)) / 1000; return !st.calm && t < .5 ? Math.sin(t / .5 * Math.PI) * .30 : 0; }
    }
  };
}
