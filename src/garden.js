/* A corner of the meadow, seen from as high up as the path is (land.js), for the games that
 * are played outside: the picnic, the robot, the slide and the mail. The same grass, the
 * same trees, the same light, so that he is still where he was. And the things that stand in it:
 * they are here once, for the game and for the small one on the path.
 */
import { M, chain, shape, rgb, mix, dice, clamp } from "./stage.js";
import { kit } from "./land.js";
import { GLYPH, lineOf } from "./art.js";

const H2 = Math.PI / 2, DARK = rgb("#3b352e"), WHITE = [.97, .97, .96], RED = rgb("#dd5347"), SUN = rgb("#ffc93a"), WOOD = rgb("#a9763d");
const ring = (r, y, z, w, n = 40) => shape.tube(Array.from({ length: n }, (_, i) => { const a = i / n * 6.28318; return [Math.cos(a) * r, y, Math.sin(a) * z]; }), w, 6, true);
const OWN = {
  ball: () => shape.ball(12), dot: () => shape.ball(4), soft: () => shape.box(1, 1, 1, .2), box: () => shape.box(1, 1, 1, .05), round: () => shape.box(1, 1, 1, .34),
  tile: () => shape.box(1, 1, 1, .03, 1, false),
  hoop: () => ring(1, 0, 1, .05), inside: () => shape.spin([[0, -.10], [.72, -.10], [.94, -.62], [1, -1]], 40, .5),
  grip: () => shape.tube(Array.from({ length: 19 }, (_, i) => { const a = i / 18 * Math.PI; return [Math.cos(a), -Math.sin(a), 0]; }), .055, 8),
  pin: () => shape.spin([[0, -1], [.8, -1], [1, -.97], [1, 0], [0, 0]], 14, .5), cone: () => shape.spin([[0, 0], [1, 0], [0, -1]], 24, .5),
  smile: () => shape.tube(Array.from({ length: 11 }, (_, i) => { const a = .35 + i / 10 * 2.44; return [Math.cos(a), Math.sin(a), 0]; }), .10, 6),
  heart: () => shape.slab(Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.2832; return [Math.sin(a) ** 3 * 1.05, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15]; }), .5, .2)
};

/* the things. on(mesh, where, colour, how) puts one down; everything is one wide and stands on 0 */
export function models(S){
  const m = n => S().mesh("yard-" + n, OWN[n]), rail = kitOf(S);
  return { m,
    /* a basket: woven, open, with room in it. MOUTH is where its edge is */
    basket(on, stripes = 0){
      const R = j => .335 + j * .021, HUE = [["#dba75e", "#c78c46", "#e9bd78"], ["#c98a5a", "#ad6d40", "#dba57a"], ["#e6c98a", "#cfae68", "#f3dda8"]][stripes % 3].map(rgb), D = .74;
      on(m("inside"), M.at(0, 0, 0, .43, .46, .43 * D), mix(HUE[1], DARK, .35), { gloss: .05 });
      for(let j = 0; j < 7; j++) for(let i = 0; i < 22; i++){ const a = (i + j % 2 * .5) / 22 * 6.28318, r = R(j) + (i % 2 ? .010 : -.004); on(m("round"), chain(M.at(Math.cos(a) * r, -.045 - j * .063, Math.sin(a) * r * D), M.ry(-a), M.at(0, 0, 0, .045, .064, .118 * r / .4)), HUE[(i + j) % 2], { gloss: .12 }); }
      for(const [y, r, w] of [[-.475, .485, 1], [-.015, .345, .9]]) on(m("hoop"), M.at(0, y, 0, r, r * w, r * D), HUE[2], { gloss: .2 });
    },
    grip(on, stripes = 0){ on(m("grip"), M.at(0, -.44, 0, .44, .52, .44), rgb(["#c78c46", "#ad6d40", "#cfae68"][stripes % 3]), { gloss: .2 }); },
    /* a red and white cloth on the grass: x0 to x1, z0 to z1, y high */
    cloth(x0, x1, z0, z1, y, n = 9, col = "#e2574c"){
      const w = (x1 - x0) / n, k = Math.max(3, Math.round((z1 - z0) / w)), d = (z1 - z0) / k, C = rgb(col), L = [WHITE, mix(C, [1, 1, 1], .52), C];
      for(let i = 0; i < n; i++) for(let j = 0; j < k; j++) S().put(m("tile"), M.at(x0 + (i + .5) * w, y - 1.5, z0 + (j + .5) * d, w * 1.004, 5, d * 1.004), L[i % 2 + j % 2], { gloss: .02, cast: false });
      for(let i = 0; i < n * 2; i++) for(const z of [z0, z1]) S().put(m("tile"), M.at(x0 + (i + .5) * w / 2, y - 1, z + (z === z0 ? -d * .10 : d * .10), w * .12, 3, d * .24), WHITE, { gloss: .02, cast: false });
    },
    /* The robot. A friendly one: round corners, big eyes, a heart on its hat. lit: how much each half of its front is
       shining, join: 0 apart, 1 together, arm: up in the air, look: where its eyes are, wink: shut, coat: its paint */
    robot(on, { lit = [0, 0], join = 0, arm = 0, look = 0, wink = 0, coat = 0, talk = 0, walk = 0 } = {}){
      const [A, B, C] = [["#4db6b0", "#8fdcd3", "#ffc93a"], ["#f08a5d", "#ffc4a3", "#4aa3df"], ["#7c8fe0", "#c3cdfa", "#ffc93a"], ["#6cbf6a", "#bfe8b4", "#ef6f8a"]][coat % 4].map(rgb), O = { gloss: .55 }, P = (n, x, y, z, w, h, d, c, o = O) => on(m(n), M.at(x, y, z, w, h, d), c, o);
      for(const e of [-1, 1]){ const up = Math.max(0, e * walk) * .05; P("round", e * .13, -.045 - up, -.02, .19, .09, .26, DARK, { gloss: .3 }); P("pin", e * .13, -.07 - up, 0, .045, .13, .045, rgb("#b9c4cc")); }
      P("round", 0, -.375, 0, .56, .42, .40, A); P("soft", 0, -.375, -.185, .49, .33, .05, B, { gloss: .3 });
      P("pin", 0, -.57, 0, .06, .07, .06, rgb("#b9c4cc")); P("round", 0, -.765, 0, .50, .32, .37, A); P("soft", 0, -.765, -.17, .42, .235, .05, WHITE, { gloss: .4 });
      for(const e of [-1, 1]){
        P("ball", e * .27, -.765, 0, .045, .075, .075, C); P("ball", e * .095, -.785, -.195, .062, .066, .022, rgb("#e6f4fb"), { gloss: .8 });
        if(wink > .5) P("soft", e * .095, -.785, -.222, .10, .016, .014, DARK); else { P("ball", e * .095 + look * .022, -.783, -.215, .036, .042, .014, DARK, { gloss: .9 }); P("dot", e * .095 + look * .022 + .012, -.800, -.231, .012, .013, .006, WHITE, { glow: .5 }); }
        P("dot", e * .165, -.725, -.196, .026, .017, .008, rgb("#ff9f92"), { cast: false });
        /* its arms: down by its sides, or right up */
        const a = arm > 0 ? arm * 2.5 : .12, s = chain(M.at(e * .30, -.50, 0), M.rz(-e * a)); on(m("ball"), chain(s, M.at(0, 0, 0, .062)), C, O); on(m("pin"), chain(s, M.at(0, .24, 0, .036, .24, .036)), rgb("#b9c4cc"), O); on(m("ball"), chain(s, M.at(0, .27, 0, .068, .062, .068)), A, O); on(m("ball"), chain(s, M.at(-e * .050, .255, -.035, .026, .036, .026)), A, O);
      }
      on(m("smile"), M.at(0, -.725 - talk * .008, -.198, .055, .040 + talk * .03, .10), rgb("#c9564a"), { cast: false });
      P("pin", 0, -.92, 0, .014, .085, .014, rgb("#b9c4cc")); P("heart", 0, -1.045, 0, .050, .050, .050, RED, { gloss: .6, glow: .25 + talk * .5 });
      /* the two halves of a word */
      const x = .125 - join * .0145; [-1, 1].forEach((e, i) => { P("round", e * x, -.375, -.215, .218, .225, .055, mix(rgb("#fff6de"), rgb("#ffd44d"), lit[i]), { gloss: .5, glow: .10 + lit[i] * .55 }); });
      return x;
    },
    /* a mailbox on a post, its flag up */
    mailbox(on, flag = 1, col = "#d9483b"){
      const C = rgb(col); on(m("pin"), M.at(0, 0, 0, .050, .52, .050), WOOD, { gloss: .1 }); on(m("round"), M.at(0, -.66, 0, .44, .32, .54), C, { gloss: .5 }); on(m("soft"), M.at(0, -.655, -.262, .34, .235, .030), mix(C, [1, 1, 1], .28), { gloss: .5 }); on(m("box"), M.at(0, -.70, -.281, .24, .034, .012), DARK, { cast: false }); on(m("dot"), M.at(0, -.60, -.282, .026), SUN, { gloss: .7 });
      const f = chain(M.at(.235, -.66, .05), M.rx(-H2 * (1 - flag))); on(m("box"), chain(f, M.at(0, -.12, 0, .022, .26, .030)), SUN, { gloss: .4 }); on(m("soft"), chain(f, M.at(0, -.225, -.055, .026, .10, .13)), SUN, { gloss: .4 });
    },
    /* a letter in the mail, face on: w wide and h high, its middle at t */
    envelope(on, t, w, h, thick){
      on(m("box"), chain(t, M.at(0, 0, 0, w, h, thick)), rgb("#fff8ea"), { gloss: .1 }); on(m("box"), chain(t, M.at(w * .395, -h * .30, -thick * .5, w * .13, h * .28, thick * .2)), rgb("#ef8fa6"), { gloss: .2, cast: false }); on(m("heart"), chain(t, M.at(w * .395, -h * .30, -thick * .64, w * .035, w * .035, thick * .2)), WHITE, { cast: false });
      for(let i = 0; i < 16; i++) for(const e of [-1, 1]) on(m("tile"), chain(t, M.at((i - 7.5) * w * .060, e * h * .468, -thick * .47, w * .033, h * .030, thick * .16)), i % 2 ? rgb("#4aa3df") : RED, { cast: false });
    },
    /* a small house. door: 0 shut, 1 wide open. Its sign goes at SIGN */
    house(on, { wall = "#fbf0dc", roof = "#d2604a", leaf = "#3b86b8", door = 0 } = {}){
      const W = rgb(wall), R = rgb(roof), front = -.27; on(rail("box"), M.at(0, -.36, 0, .86, .72, .54), W, { gloss: .03 }); on(rail("box"), M.at(0, -.02, 0, .90, .05, .58), mix(W, DARK, .25), { gloss: .03 });
      on(rail("gable"), chain(M.at(0, -.70, 0), M.ry(H2), M.at(0, 0, 0, .345, .36, .49)), mix(R, DARK, .15), { gloss: .05 }); const lean = Math.atan2(.36, .345);
      for(let j = 0; j < 5; j++) for(let i = 0; i < 8 - j % 2; i++){ const f = (j + .42) / 5; on(rail("soft"), chain(M.at((i - (7 - j % 2) / 2) * .126, -.712 - f * .36, -.345 * (1 - f) - .008), M.rx(lean), M.at(0, 0, 0, .121, .032, .130)), mix(R, [1, .8, .6], ((i * 7 + j * 5) % 5) * .05), { gloss: .12 }); }
      on(rail("soft"), M.at(0, -1.065, 0, 1.02, .042, .075), mix(R, [1, 1, 1], .14), { gloss: .2 });
      on(rail("hole"), M.at(0, 0, front - .008), rgb("#ffd98f"), { glow: .5, cast: false }); on(rail("arch"), M.at(0, 0, front - .010), WHITE, { gloss: .3 });
      const d = chain(M.at(-.16, 0, front - .022), M.ry(1.9 * door)); on(rail("leaf"), d, rgb(leaf), { gloss: .4 }); on(m("dot"), chain(d, M.at(.268, -.19, -.032, .017)), SUN, { gloss: .8 });
      on(rail("soft"), M.at(0, -.010, front - .08, .32, .03, .14), rgb("#cfc6b4"), { gloss: .1 });
    }
  };
}
/* the meshes that the places on the path have already */
const kitOf = S => { const k = kit(S); return n => n === "gable" ? k.rail(n) : k.m(n); };

/* Where it is. Everything on the page is put on the ground at the place where its feet are. */
const LIKE = [{ sky: "#5db7ea", a: "#80c763", b: "#5fae4e", hill: ["#8fcb74", "#74b968"] }, { sky: "#7cc3ea", a: "#8ccb68", b: "#66b254", hill: ["#a9d47c", "#84c06c"] }, { sky: "#69b4e6", a: "#77c26c", b: "#54a655", hill: ["#7fc583", "#66b174"] }];
export function garden(seed = 1, { edge = .165, trees = [], blooms = 26, tufts = 46 } = {}){
  let st, made = "", stuff = []; const K = kit(() => st), things = models(() => st), G = {};
  function plant(W, H, clear){
    const r = dice(seed), u = Math.min(W, H * .7); stuff = [];
    for(const [sx, sy, s] of trees[W > H * 1.15 ? 1 : 0] || []){ const [x, z] = G.at(sx * W, sy * H); stuff.push({ what: "tree", x, z, s: s * u * G.k(z), r: r(), n: r(), c: stuff.length }); }
    for(const [what, n, size] of [["bloom", blooms, 1], ["tuft", tufts, 1]]) for(let i = 0; i < n; i++){ const sx = r() * W, sy = H * (edge + .06 + r() * (.96 - edge)); if(clear(sx / W, sy / H)) continue; const [x, z] = G.at(sx, sy); stuff.push({ what, x, z, s: u * .72 * size * (.8 + r() * .5) * G.k(z), r: r(), n: r(), c: r() * 3 | 0 }); }
  }
  return Object.assign(G, { K, things, tint: 0,
    k: z => st.k(z), y: 0,
    /* a point on the screen, as a place on the ground */
    at(sx, sy){ const z = st.F * ((G.y - st.cy) / (sy - st.cy) - 1); return [st.wx(sx, z), z]; },
    /* an element, by where it has been put and not by how it is hopping */
    foot: el => G.at(el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight),
    /* How far back a thing on its way somewhere is: never further than the grass under it. It is put where it is going
       as soon as it goes, and used to be as far away as that at once, so it went into the ground and came up out of it again */
    air: (el, z, b, front = 1e9) => el.fly > performance.now() && b > st.cy + 9 ? Math.min(z, front, G.at(0, b)[1]) : z,
    /* just in front of something that stands with its feet at y on the screen and is w wide: so that a thing in the air goes past it on his side.
       With b (the bottom of what flies) and the thing's height h: only until it is over the top of it, and from there on back to its own place, shadow and all */
    before: (y, w, b = 1e9, h = 0) => { const z = G.at(0, y)[1]; return z - w * G.k(z) * .5 + G.far * clamp((y - h - b) / (w * .5), 0, 1); },
    begin(s, clear = () => false){
      st = s; const { W, H } = st, L = LIKE[G.tint % 3]; st.F = Math.hypot(W, H) * 1.5; G.y = H * 1.05; st.cy = G.y - st.F * .80; st.cx = W * .5 + (st.calm ? 0 : Math.sin(st.t * .21) * W * .022);
      const e = H * edge, far = G.far = st.F * ((G.y - st.cy) / (e - st.cy) - 1), key = [W, H].join(); if(made !== key){ const c = st.cx; st.cx = W * .5; plant(W, H, clear); st.cx = c; made = key; }
      st.sky = [rgb(L.sky), rgb("#d9f1fb"), rgb("#eaf6f3")]; st.room = 1; st.stars = 0; st.sun = [-.50, -.80, -.40]; st.sunC = [1.10, .99, .82]; st.skyC = [.50, .58, .64]; st.gndC = [.36, .38, .26];
      st.fog = [...rgb("#e4f4f4"), 1]; st.fogAt = [.16 / st.F, far * .55]; st.unit = Math.min(W, H) * .2; st.soft = 1.3; st.orb = [W * (W > H ? .60 : .80), H * edge * .40, Math.min(W, H) * .055, 0]; st.orbC = rgb("#ffe27a");
      const mid = far * .30; st.look = { c: [st.cx, G.y, mid], w: W * st.k(mid) * .60, h: far * .48 + H * .2, d: st.F * 6 };
      st.ground = { a: rgb(L.a), b: rgb(L.b), track: [-1e6, 1, 0, 0], roll: 0, sea: 0, old: null };
      st.put(K.rail("ground"), M.at(st.cx, G.y, -st.F * .3, st.F * 9, 1, far + st.F * .3), [1, 1, 1], { kind: 1, gloss: .02, cast: false });
      const wide = W > H * 1.15, N = wide ? 13 : 7;
      for(let i = 0; i < N; i++){ const h = (i + seed) % 3, z = far * (1.02 + h * .10), k = st.k(z), base = st.wy(e + 6, z), up = base - st.wy(H * (edge - (wide ? .075 : .037) - h * (wide ? .036 : .024)), z), w = W * k * (.24 + ((i + 8) * 7 % 4) * .03) * (wide ? .56 : 1), X = W / 2 + (i / (N - 1) - .5) * W * k * 1.15; st.put(K.m("ball"), M.at(X, base, z + w * .3, w, up, w * .3), mix(rgb(L.hill[0]), rgb(L.hill[1]), h / 2), { gloss: .02, cast: false }); }
      for(const [x, y, q, v] of [[.40, .26, .16, 5], [.86, .56, .11, 3.4], [.06, .55, .12, 4]]){ const z = far * 1.6, k = Math.min(W, H * 1.2) * q * st.k(z), dx = st.calm ? 0 : st.t * v, X = st.wx((x * W + dx + W * .2) % (W * 1.4) - W * .2, z), Y = st.wy(y * e, z); for(const [a, b, c] of [[-.36, .06, .20], [-.13, -.10, .28], [.14, -.03, .24], [.36, .08, .17], [.02, .10, .24]]) st.put(K.rail("cloud"), M.at(X + a * k, Y + b * k, z, c * k, c * k * .82, c * k * .5), [1, 1, 1], { gloss: .02, glow: .3, cast: false }); }
      for(const o of stuff) K.GROW[o.what](o, G.y, far);
      return G;
    },
    /* A picture on the page (art.js), standing where it is, on its own lowest point: most of them have empty paper under
       them, and hung over the grass by that much. z: how far back it is, if it isn't on the ground. held: something has
       hold of it (1), or has just let go (less), and it stands on that. on: how high up it stands, if that isn't the ground */
    pic(el, { z = null, air = false, held = false, on = null, a = 1 } = {}){
      const p = el.querySelector(".pic") || el, q = st.rect(p); if(q.w < 3) return; const im = p.querySelector("svg"), d = im ? st.drawing("w-" + (el.word || im.innerHTML), im.innerHTML, "-30 -24 160 140") : st.emoji(p.textContent), size = parseFloat(getComputedStyle(p).fontSize), big = q.w / (p.offsetWidth || q.w), w = size * big;
      const foot = el.offsetTop + el.offsetHeight, low = el.offsetTop + (p === el ? 0 : p.offsetTop) + p.offsetHeight / 2 + ((d.low || 124) - 74) / 100 * size, left = el.fly - performance.now(); let at = G.air(el, z == null ? G.at(0, Math.min(foot, low))[1] : z, q.b);
      /* thrown to somebody who is nearer: it comes nearer as it goes. It was there at once, and its shadow leapt across the cloth */
      if(!(left > 0)) el.from = at; else if(at < el.from){ const t = clamp((1 - left / el.long) / .45, 0, 1); at += (el.from - at) * (1 - t * t * (3 - 2 * t)); }
      st.picture(d, st.wx(q.cx, at), st.wy(q.cy + ((on == null ? +held : 1) * Math.max(0, foot - low) * big), at), at, w / 100 * st.k(at), true, a, held ? "sign" : air); if((z == null || on != null) && !air) st.touch(st.wx(q.cx, at), on == null ? G.y - 2 : on, at, w * .40 * st.k(at), .42 * clamp(1 - (foot - q.b) / (w * .8), 0, 1), .5);
    },
    /* one with eyes */
    who(el, { on = G.y - 3, front, ...o } = {}){
      const f = el.querySelector(".friend"); if(!f) return; const down = o.z == null, z = down ? G.foot(el)[1] : o.z, b = st.rect(f).b, at = G.air(el, z, b, front && front(b));
      st.friend(f, at, { sit: +down, ...o, on: at < z - 1 ? G.y - 3 : on });
    }
  });
}

/* A word in the game's own letters, all on one line. [{ ch, x: its middle, drop: how far a tail moved it up }] in units
   of a hundredth of a letter, and how wide it is. Only the letters: nothing in here is ever turned or leant */
const pens = new Map();
export function spell(word){
  if(pens.has(word)) return pens.get(word);
  const c = document.createElement("canvas").getContext("2d"); c.font = '800 100px "Baloo 2"'; let x = 0; const out = [];
  for(const ch of word){ const w = c.measureText(ch).width; out.push({ ch, x: x + w / 2, drop: GLYPH.y - lineOf(ch) }); x += w; }
  for(const o of out) o.x -= x / 2; out.w = x; if(document.fonts.check('800 100px "Baloo 2"')) pens.set(word, out); return out;
}
/* painted on something: its middle at x, the line it stands on at y, `u` for each hundredth */
export function print(st, word, x, y, z, u, col, thick = 3, gap = 0){
  const S = spell(word); S.forEach((o, i) => st.stamp(o.ch, x + (o.x + (i - (S.length - 1) / 2) * gap) * u, y - 31 * u + o.drop * u, z, u, typeof col === "function" ? col(i) : col, thick));
}
