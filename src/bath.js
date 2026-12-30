/* Bath time, for real: tiles, a deep tub of water, a rubber duck, a sponge full of holes,
 * and a heap of foam with somebody in it.
 *
 * The heap is the very same one wash.js wipes away, bit by bit (foam.js). Here every bit of it
 * is a ball. Everything stands exactly where the page has it: see stage.js.
 */
import { M, chain, shape, rgb, hsl, mix, dice, clamp } from "./stage.js";
import { at, blush } from "./foam.js";

/* one for each look (change.js): the tiles, and the two halves of the sponge */
const TILES = ["#a9e0dc", "#f7c6cf", "#c9d3f6", "#cfe8b4"], SPONGE = [["#ffd34f", "#52b981"], ["#ff9fbd", "#7a68c9"], ["#7cc4f2", "#ff9d3c"]];
const H2 = Math.PI / 2, WHITE = [.97, .98, .98], FOAM = [.90, .95, .98], STEEL = rgb("#b9c9d2"), WATER = rgb("#58b4dc"), YELLOW = rgb("#ffd030");
const bulb = (k, a, b) => p => p.map((v, i) => v * [1, a, b][i] * (1 + k * p[0]));

const MAKE = {
  ball: () => shape.ball(12), dot: () => shape.ball(5), foam: () => shape.ball(5), suds: () => shape.ball(8), block: () => shape.box(1, 1, 1, .06), soft: () => shape.box(1, 1, 1, .2),
  sponge: () => shape.box(1.02, .46, .52, .17), scour: () => shape.box(1.03, .22, .53, .08),
  sheet: () => { const o = [], n = 24; for(let j = 0; j < 6; j++) for(let i = 0; i < n; i++){ const P = (a, b) => [a / n * 2 - 1, 0, b / 6]; for(const p of [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j), P(i + 1, j + 1), P(i, j + 1)]) o.push(...p, 0, -1, 0); } return o; },
  wall: () => { const o = []; for(const p of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) o.push(p[0], p[1], 0, 0, 0, -1); return o; },
  body: () => shape.ball(14, p => { const tail = Math.max(0, -p[0]) ** 3; return [p[0] * 1.12, p[1] * .74 - tail * .62, p[2] * .82 * (1 - tail * .45)]; }),
  wing: () => shape.ball(9, p => { const t = Math.max(0, -p[0]) ** 2; return [p[0], p[1] * .62 - t * .45, p[2] * .3]; }),
  bill: () => shape.ball(9, p => { const t = Math.max(0, p[0]); return [p[0], p[1] * .30 * (1 - t * .35) - t * .16, p[2] * (.62 - .1 * t)]; }),
  rose: () => shape.spin([[0, -1.1], [.16, -1.1], [.18, -.62], [.5, -.42], [.88, -.12], [1, .06], [1, .16], [.94, .20], [0, .20]], 32, .6),
  pipe: () => shape.spin([[.115, -4], [.115, 0], [0, 0]], 16, .5),
  cord: () => shape.tube([[-1, 0, 0], [1, 0, 0]], 1, 8),
  peg: () => shape.join([[shape.box(.34, 1, .30, .1), M.at(-.18, 0, 0)], [shape.box(.34, 1, .30, .1), M.at(.18, 0, 0)]]), ring: () => shape.tube(Array.from({ length: 20 }, (_, i) => [Math.cos(i / 20 * 6.283), Math.sin(i / 20 * 6.283), 0]), .16, 8, true),
  shelf: () => shape.box(1, 1, 1, .1), bottle: () => shape.spin([[0, 0], [.34, 0], [.38, -.05], [.38, -.72], [.30, -.84], [.14, -.90], [.14, -1], [0, -1]], 22, .5), cap: () => shape.spin([[0, 0], [.17, 0], [.17, -.18], [0, -.18]], 16, .5)
};

export const TINT = .42;                                                              /* how much of a letter's colour the foam on it takes on */
const EYES = .36, TUB = .55, WALL = 1.5, ROW = .66;                                   /* his eyes are this far down the page; and how far back the letter is, the tiles, and those that have jumped back in, in eye-lengths */
/* How far down the page the water is where those stand, if it is at `rise` where the big one stands */
export const inRow = (H, rise) => H * EYES + (rise - H * EYES) * (1 + TUB) / (1 + ROW);

export function bathroom(world, bath){
  let st, foam = [], made = "", last = { x: 0, y: 0, a: 0, vx: 0 }, seenAt = new WeakMap();
  const m = n => st.mesh("bath-" + n, MAKE[n]), age = el => { if(!seenAt.has(el)) seenAt.set(el, st.t); return st.t - seenAt.get(el); };

  function lay(){
    const r = dice(12), hill = x => .55 + .45 * Math.sin(x * 9.4 + 1) * Math.sin(x * 4.1); foam = [];
    for(let i = 0; i < 190; i++){ const x = r() * 1.36 - .18, h = r(); foam.push({ x, z: 1.05 + r() * .17, r: .011 + r() * .021, n: r() * 6, lift: h * (.030 + .055 * hill(x)) }); }     /* a bank of it along the back */
    for(let i = 0; i < 60; i++){ const e = i % 2 ? 1 : -1, d = r(); foam.push({ x: .5 + e * (.56 - d * .13), z: .40 + r() * .55, r: .010 + r() * .018, n: r() * 6, lift: (1 - d) * r() * .045 }); }   /* and down the two sides */
    made = st.W + "x" + st.H;
  }

  /* a duck in the water, `n`: where it is in its rocking */
  const seat = (x, y, z, s, tall, n) => chain(M.at(x, y, z), M.ry(-.42 + (st.calm ? 0 : Math.sin(st.t * .7 + n) * .16)), M.rz(st.calm ? 0 : Math.sin(st.t * 1.1 + n) * .06), M.at(0, 0, 0, s, s * tall, s));
  function quack(x, y, z, s, tall, n){
    const t = seat(x, y, z, s, tall, n), g = { gloss: .75 };
    st.put(m("body"), chain(t, M.at(-.10, .42, 0, .92)), YELLOW, g); st.put(m("ball"), chain(t, M.at(.42, -.38, 0, .54)), YELLOW, g);
    for(const e of [-1, 1]){ st.put(m("wing"), chain(t, M.at(-.28, .28, e * .70, .52)), mix(YELLOW, [1, .62, .1], .35), g); st.put(m("ball"), chain(t, M.at(.66, -.50, e * .36, .125, .15, .10)), [1, 1, 1], g); st.put(m("dot"), chain(t, M.at(.70, -.50, e * .425, .075, .095, .06)), [.10, .08, .08], { gloss: .9 }); }
    st.put(m("bill"), chain(t, M.at(.98, -.26, 0, .30)), rgb("#f2822b"), g); st.put(m("bill"), chain(t, M.at(.93, -.17, 0, .22, .24, .24)), rgb("#dc6a1c"), g);
  }

  return {
    size(s){ st = s; made = ""; },
    frame(s, dt){
      st = s; const { W, H } = st;
      st.F = Math.hypot(W, H) * .78; st.cx = W * .5 + (st.calm ? 0 : Math.sin(st.t * .21) * W * .018); st.cy = H * EYES;
      if(made !== W + "x" + H) lay();
      const F = st.F, zt = F * TUB, zw = F * WALL, sp0 = world.querySelector(".spot"), rise = sp0 && sp0.offsetHeight ? sp0.offsetTop + sp0.offsetHeight * 118 / 130 : H * .85;    /* the water comes up to its feet and no higher */
      const top = st.wy(rise, zt), kt = st.k(zt), S = Math.min(W, H);
      st.room = 1; st.stars = 0; st.sky = [[.80, .93, .92], [.90, .97, .96], [.9, .96, .96]]; st.orb = [W * .4, H * .2, 0, 0];
      st.sun = [-.42, -.74, -.52]; st.sunC = [.86, .82, .74]; st.skyC = [.62, .66, .68]; st.gndC = [.42, .50, .54]; st.fog = [1, 1, 1, 0]; st.fogAt = [0, 0];
      st.unit = S * .26 * st.k(zw) * .62; st.soft = 1.5;
      st.look = { c: [W / 2, st.wy(H * .52, zt), F * .75], w: Math.max(W * 1.25, H * .9), h: H * 1.5, d: F * 3 };

      /* the room */
      st.put(m("wall"), M.at(st.cx, H * .5, zw, W * 2.4, H * 2.6, 1), rgb(TILES[world.dataset.tiles | 0]), { kind: 2, gloss: .55, cast: false });
      for(const [y, h, c] of [[.335, .075, "#ffd873"], [.305, .012, "#ffffff"], [.365, .012, "#ffffff"]]) st.put(m("block"), M.at(st.cx, st.wy(H * y, zw), zw - F * .004, W * 4, H * h * st.k(zw), F * (h < .02 ? .030 : .016)), rgb(c), { gloss: .6, cast: false });

      /* the tub: a far rim, the water, and a near rim */
      const rim = (z, y) => { const k = st.k(z); st.put(m("soft"), M.at(st.cx, st.wy(y, z), z, W * 3.4 * k, S * .055 * k, F * .10), WHITE, { gloss: .8 }); };
      const far = F * 1.28; rim(far, H * .765);
      st.put(m("block"), M.at(st.cx, top + S * .3, far, W * 5, S * .7, F * .05), WHITE, { gloss: .6 });
      st.put(m("sheet"), M.at(st.cx, top, -F * .30, W * 3, 1, far + F * .28), WATER, { kind: 4, gloss: .9, cast: false });

      const bob = i => st.calm ? 0 : Math.sin(st.t * 1.3 + i) * S * .004;
      for(const f of foam){ const z = F * f.z, k = st.k(z), R = S * f.r * k * 1.25; st.put(m("foam"), M.at(st.wx(f.x * W, z), top - R * .3 - f.lift * S * k + bob(f.n) * k, z, R), FOAM, { gloss: .30, glow: .20 }); }

      const collar = (r, z) => { const k = st.k(z), low = st.wy(r.y + r.h * 113 / 130, z); for(let i = 0; i < 34; i++){ const q = dice(i + 140), a = (i + q() * .8) / 34 * .92 - .46, R = r.w * (.017 + q() * .017) * k; st.put(m("foam"), M.at(st.wx(r.cx + a * r.w, z), Math.max(low + R, top - R * .55) + (1 - (a / .46) ** 2) * r.w * .010 * k + bob(i) * k * .5, z - F * (.004 + q() * .018), R), FOAM, { gloss: .30, glow: .20 }); } };

      /* whoever is in the bath */
      const spot = world.querySelector(".spot"), svg = spot && spot.querySelector(".friend");
      if(svg){
        st.friend(svg, zt);
        /* a little foam round where it stands, all of it below the letter itself */
        { const r = st.rect(spot); for(let i = 0; i < 26; i++){ const q = dice(i + 40), e = i % 2 ? 1 : -1, a = e * (.34 + q() * .34), R = r.w * (.018 + q() * .026) * kt; st.put(m("foam"), M.at(st.wx(r.cx + a * r.w, zt), top - R * .3 + bob(i) * kt, zt - F * (.01 + q() * .07), R), FOAM, { gloss: .30, glow: .20 }); } }
        /* and a collar of it in front, just where the water meets them: they were cut off by a straight line */
        collar(st.rect(spot), zt);
        const pic = spot.querySelector(".pic");
        if(pic){ const r = st.rect(pic), im = pic.querySelector("svg"), d = im ? st.drawing("w" + pic.innerHTML.length + pic.textContent, im.innerHTML, "-30 -24 160 140") : st.emoji(pic.textContent); if(r.w > 2) st.picture(d, st.wx(r.cx, zt), st.wy(r.cy, zt), zt, r.w / 100 * kt); }
      }

      /* The heap over it. What lies on top is a little nearer to him, so the light and the dark make it round */
      const lies = bath.foam();
      if(lies){
        const { heap, box, hue } = lies, now = performance.now(), u = box.w / 100, its = hsl(hue, .95, .60), push = F * .30;
        const afloat = y => Math.min(zt, (rise - st.cy) / (box.y + y * u - st.cy) * (zt + F) - F);          /* how near the water is that he sees at y */
        for(const b of heap.balls){
          const p = at(b, now, st.calm); if(!p || p[2] < .2) continue; const off = b.off !== null, lay = zt - (b.top ? 19 + b.froth * 8 : 8 + b.froth * 4) * u * kt;
          /* on the letter; in front of the sponge; on its way down; and in the water */
          let z = lay; if(off && b.held) z = push + (lay - push) * Math.max(0, 1 - (now - b.off) / 160); else if(off && !b.of) z = afloat(b.land) + ((b.carried ? push : lay) - afloat(b.land)) * clamp(1 - (p[1] - b.from) / Math.max(1, b.land - b.from), 0, 1);
          const k = st.k(z), sway = st.calm || off ? 0 : Math.sin(st.t * 1.2 + b.n) * .55, R = p[2] * u * k, red = off ? 0 : blush(b, now) * TINT;
          st.put(m(b.top && !b.froth || off && !b.of ? "suds" : "foam"), M.at(st.wx(box.x + p[0] * u, z), b.wet ? top - R * .25 + bob(b.n) * k : st.wy(box.y + (p[1] + sway) * u, z), z, R), red ? mix(FOAM, its, red) : FOAM, { gloss: .30, glow: .20 });
        }
      }
      /* and the one that is on its way up to the line */
      const going = world.querySelector(".going");
      if(going && going.firstChild){ const a = going.getAnimations()[0], p = a ? a.effect.getComputedTiming().progress || 0 : 1; st.friend(going.firstChild, zt + (F * 1.36 - zt) * p, { thick: 11 - 3 * p }); }

      /* the washing line, and who is on it */
      const line = world.querySelector(".rope"), zl = F * 1.36, kl = st.k(zl);
      if(line){
        const r = st.rect(line), y0 = Math.min(r.y, 0) + 2, P = i => { const a = i / 15 - 1; return [st.wx(W / 2 + a * W * .56, zl), st.wy(y0 + (1 - a * a) * (r.b - y0), zl)]; };
        for(let i = 0; i < 30; i++){ const [ax, ay] = P(i), [bx, by] = P(i + 1), l = Math.hypot(bx - ax, by - ay); st.put(m("cord"), chain(M.at((ax + bx) / 2, (ay + by) / 2, zl), M.rz(Math.atan2(by - ay, bx - ax)), M.at(0, 0, 0, l * .53, 2.3 * kl, 2.3 * kl)), rgb("#d9a866"), { gloss: .15, cast: false }); }
      }
      world.querySelectorAll(".pegged").forEach(b => {
        const f = b.firstElementChild; if(!f) return; const r = st.rect(b), off = b.classList.contains("off");
        if(off){              /* he sent it back into the bath: it comes nearer as it falls */
          const fall = b.getAnimations().find(a => !a.animationName), z = zl + (F * ROW - zl) * (fall ? fall.effect.getComputedTiming().progress ?? 1 : 1);
          st.friend(f, z, { thick: 9 }); if(b.classList.contains("in")) collar(r, z); return;
        }
        st.friend(f, zl, { thick: 8 });
        st.put(m("peg"), M.at(st.wx(r.cx, zl), st.wy(r.y + r.h * .17, zl), zl - 9 * r.w / 100 * kl, r.w * .13 * kl, r.h * .19 * kl, r.w * .13 * kl), rgb("#e8953a"), { gloss: .3 });
      });

      /* the duck */
      const duck = world.querySelector(".duck");
      if(duck && !duck.classList.contains("away")){
        const jump = duck.getAnimations().find(a => !a.animationName), far = jump ? 1 - (jump.effect.getComputedTiming().progress ?? 1) : 0;      /* out of the foam she comes from behind it */
        const r = st.rect(duck.firstElementChild || duck), z = F * .16 + (zt + F * .10 - F * .16) * Math.min(1, far * 1.5), k = st.k(z), s = r.w * .40 * k, x = st.wx(r.cx, z), y = st.wy(r.cy, z), tall = clamp(r.h / (r.w * .84), .7, 1.4), look = world.dataset.duck | 0;
        quack(x, y, z, s, tall, 0);
        if(look === 1){ const t = chain(seat(x, y, z, s, tall, 0), M.at(.36, -.86, 0), M.rz(-.16)); st.put(m("cap"), chain(t, M.at(0, .02, 0, 2.05, .62, 2.05)), rgb("#2f6fb5"), { gloss: .3 }); st.put(m("ball"), chain(t, M.at(0, -.18, 0, .43, .20, .43)), WHITE, { gloss: .3 }); st.put(m("dot"), chain(t, M.at(.33, -.06, 0, .07)), rgb("#f6c945"), { gloss: .9 }); }      /* a sailor's cap */
        /* her little ones, swimming after her */
        for(let i = 0; i < look - 1; i++){ const c = s * .46, a = st.calm ? 0 : Math.sin(st.t * 1.2 + i * 1.9), q = z + s * (.5 + i * .3); quack(x + s * (1.72 + i * 1.16) + a * s * .06, y + s * .30 - i * s * .06, q, c, 1, 1.3 + i * 1.7); }
      }

      /* the sponge, which follows his finger and leans the way it is going */
      const sp = world.querySelector(".sponge");
      if(sp){
        const r = st.rect(sp), w = sp.offsetWidth, z = F * .24, k = st.k(z), dx = r.cx - last.x; last.vx += ((dt ? clamp(dx / dt / 900, -1, 1) : 0) - last.vx) * Math.min(1, dt * 8); last.x = r.cx;
        const s = w * .86 * k, t = chain(M.at(st.wx(r.cx, z), st.wy(r.cy, z), z), M.rz(-.10 + last.vx * .32), M.ry(-.35 - last.vx * .25), M.rx(.34), M.at(0, 0, 0, s));
        st.put(m("sponge"), chain(t, M.at(0, -.06, 0)), rgb(SPONGE[world.dataset.sponge | 0][0]), { kind: 6, gloss: .04 }); st.put(m("scour"), chain(t, M.at(0, .24, 0)), rgb(SPONGE[world.dataset.sponge | 0][1]), { kind: 6, gloss: .04 });
      }

      /* the shower */
      const sh = world.querySelector(".shower");
      if(sh){ const r = st.rect(sh), z = zt, k = st.k(z), s = r.w * .42 * k, t = M.at(st.wx(r.cx, z), st.wy(r.y + r.h * .66, z), z, s); st.put(m("rose"), t, STEEL, { gloss: .95, cast: false }); st.put(m("pipe"), chain(t, M.at(0, -1, 0)), STEEL, { gloss: .95, cast: false });      /* so near the top that their shadows landed far away on the tiles, like stray marks */ }

      for(const el of world.querySelectorAll(".suds")){ const r = st.rect(el), z = F * .20, k = st.k(z), g = age(el); st.puff(st.wx(r.cx, z), st.wy(r.cy, z), z, r.w * .62 * k, [1, 1, 1], clamp((1 - g) * 2.2, 0, 1) * .95, 1); }
      for(const el of world.querySelectorAll(".rain")){ const r = st.rect(el), z = zt - F * .03, y = st.wy(r.cy, z); if(!seenAt.has(el)) seenAt.set(el, r.y); if(y < top && r.y > seenAt.get(el) + 2) st.puff(st.wx(r.cx, z), y, z, 4.4 * kt, rgb("#8fd3f2"), .95, 2, 3); }
      for(const el of world.querySelectorAll(".spray")){ const r = st.rect(el), z = F * (ROW - .03), k = st.k(z), y = st.wy(r.cy, z); if(y < top) st.puff(st.wx(r.cx, z), y, z, r.w * .62 * k, rgb("#8fd3f2"), .95, 2, 1.25); }
      /* steam, and a few bubbles drifting up behind him */
      if(!st.calm) for(let i = 0; i < 11; i++){ const q = dice(i + 70), z = F * (1.0 + q() * .3), k = st.k(z), a = (st.t * (.030 + q() * .03) + q()) % 1; st.puff(st.wx(W * (q() * 1.1 - .05), z) + Math.sin(st.t * .6 + i) * 14 * k, st.wy(H * (.74 - a * .8), z), z, S * (.012 + q() * .020) * k, [1, 1, 1], .8 * Math.sin(a * 3.14), 1); }
    }
  };
}
