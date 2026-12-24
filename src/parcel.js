/* The parcel, for real: a box with a ribbon on a rug, a lid that is thrown off and
 * lands beside it, and the new letter standing in the tissue paper.
 * Everything is where the page has it: see stage.js.
 */
import { M, chain, shape, rgb, mix, dice, clamp } from "./stage.js";

const BOX = rgb("#ec7f52"), LID = rgb("#f39465"), RIBBON = rgb("#ffd44d");
const parts = {
  ball: () => shape.ball(12), side: () => shape.box(1, 1, 1, .035), lid: () => shape.box(1, 1, 1, .05), soft: () => shape.box(1, 1, 1, .16),
  tissue: () => shape.ball(4, p => p.map((v, i) => v * (1 + .34 * Math.sin(p[0] * 7 + p[1] * 9 + i)))),
  bow: () => shape.ball(12, p => { const x = (p[0] + 1) / 2, fat = Math.sin(Math.min(1, x * 1.06) ** .8 * 2.75) + .10; return [x, p[1] * fat * .34, p[2] * fat * .30]; }),
  tail: () => shape.slab([[0, -.07], [1, -.13], [.84, 0], [1, .13], [0, .07]], .09, .03),
  rug: () => shape.spin([[0, -.012], [.985, -.012], [1, -.006], [1, 0], [0, 0]], 56, .6),
  floor: () => { const o = []; for(const p of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) o.push(p[0], 0, p[1], 0, -1, 0); return o; },
  star: () => { const l = []; for(let i = 0; i < 10; i++){ const a = i / 10 * 6.2832 - 1.5708, r = i % 2 ? .46 : 1; l.push([Math.cos(a) * r, Math.sin(a) * r]); } return shape.slab(l, .35, .10); }
};

export function playroom(world){
  let st, was = null, off = 0;
  const put = (n, at, col, o) => st.put(st.mesh("parcel-" + n, parts[n]), at, col, o);

  return {
    size(s){ st = s; },
    frame(s, dt){
      st = s; const { W, H } = st, box = world.querySelector(".parcel"); if(!box) return;
      st.F = Math.hypot(W, H) * .85; st.cx = W * .5 + (st.calm ? 0 : Math.sin(st.t * .24) * W * .025); st.cy = H * .30;
      const p = box.offsetWidth, base = box.offsetTop + p * 106 / 120, z = st.F * .42, k = st.k(z), G = st.wy(base, z), D = p * .80 * k, zc = z + D / 2;
      st.room = 1; st.sky = [[1, .86, .60], [1, .955, .82], [1, 1, 1]]; st.orb = [W * .5, H * .42, 0, 0]; st.fog = [...[1, .90, .68], 1]; st.fogAt = [.42 / st.F, z + st.F * .6];
      st.sun = [-.44, -.78, -.50]; st.sunC = [.98, .88, .70]; st.skyC = [.58, .56, .56]; st.gndC = [.48, .40, .32]; st.unit = p * k * .5; st.soft = 1.6;
      st.look = { c: [W / 2, G - p * k * .7, zc], w: Math.max(p * k * 1.9, W * k * .6), h: p * k * 2.2, d: st.F * 3 };

      /* the floor and a round rug */
      put("floor", M.at(st.cx, G, -st.F * .5, st.F * 9, 1, st.F * 9), rgb("#dfa86a"), { kind: 11, gloss: .18, cast: false });
      const rug = [[1.32, "#5aa9c9"], [1.12, "#fff3dc"], [.98, "#ef8a5f"], [.62, "#ffd873"]]; rug.forEach(([q, c], i) => put("rug", M.at(W / 2 + (st.cx - W / 2) * 0, G - i * .9 * k, zc, p * k * q, p * k * .5, p * k * q * .9), rgb(c), { kind: 8, gloss: 0, cast: false }));

      /* the box. It drops, squashes and shakes just as the page says */
      const r = st.rect(box.firstElementChild), sx = r.w / 120 * k, sy = r.h / 110 * k, X = st.wx(r.x, z), Y = st.wy(r.y, z), at = (x, y, w, h, d, zz = 0) => M.at(X + x * sx, Y + y * sy, zc + zz * k, w * sx, h * sy, d);
      const open = box.classList.contains("open"); if(was !== box){ was = box; off = 0; } if(open) off = st.calm ? 9 : off + dt;
      const t = .045 * D, rib = 16;
      const wall = { gloss: .22 };
      put("side", M.at(X + 60 * sx, Y + 74 * sy, zc - D / 2 + t / 2, 92 * sx, 64 * sy, t), BOX, wall); put("side", M.at(X + 60 * sx, Y + 74 * sy, zc + D / 2 - t / 2, 92 * sx, 64 * sy, t), BOX, wall);
      for(const e of [16, 104]) put("side", M.at(X + e * sx, Y + 74 * sy, zc, 4 * sx, 64 * sy, D), BOX, wall);
      put("side", M.at(X + 60 * sx, Y + 74 * sy, zc - D / 2 - 1.2 * k, rib * sx, 64.5 * sy, 2.5 * k), RIBBON, { gloss: .5 }); for(const e of [14, 106]) put("side", M.at(X + e * sx, Y + 74 * sy, zc, 2.5 * k, 64.5 * sy, rib * sx), RIBBON, { gloss: .5 });

      if(open){                                   /* tissue paper, right up to the brim */
        put("side", M.at(X + 60 * sx, Y + 67 * sy, zc, 86 * sx, 30 * sy, D * .92), rgb("#fff1f5"));
        for(let i = 0; i < 54; i++){ const q = dice(i + 5), a = q() * 2 - 1, b = q() * 2 - 1, up = clamp(off * 5, 0, 1); put("tissue", chain(M.at(X + (60 + a * 39) * sx, Y + (53 - q() * 3 * up) * sy, zc + b * D * .36), M.ry(q() * 6), M.rx(q() * 6), M.at(0, 0, 0, (7 + q() * 4) * sx)), [[1, .97, .98], rgb("#ffd9e6"), rgb("#fff0c2")][i % 3], { gloss: .05, glow: .12 }); }
      }

      /* the lid: on, or thrown up and over and lying against the side of the box */
      const T = clamp(off / .85, 0, 1), fly = open ? T : 0, land = [X + 141 * sx, G - 21 * sx, zc + D * .42], from = [X + 60 * sx, Y + 36 * sy, zc];
      const e = fly, P = from.map((v, i) => v + (land[i] - v) * e); P[1] -= Math.sin(e * Math.PI) * p * k * .95 * (1 - e * .35); P[2] += Math.sin(Math.min(1, e * 1.25) * Math.PI) * D * 1.15 + (e < .5 ? e * D : (1 - e) * D);     /* round behind, never across the letter */
      const L = chain(M.at(...P), M.rz(e * (1.18 + 6.2832) - (e >= 1 ? 6.2832 : 0)), M.ry(e * .34)), big = D * 1.06;
      if(!open || fly > 0){
        put("lid", chain(L, M.at(0, 0, 0, 104 * sx, 20 * sy, big)), LID, { gloss: .3 }); put("side", chain(L, M.at(0, 0, 0, 16.5 * sx, 21 * sy, big * 1.012)), RIBBON, { gloss: .5 }); put("side", chain(L, M.at(0, 0, 0, 105.5 * sx, 21 * sy, 16.5 * sx)), RIBBON, { gloss: .5 });
        for(const q of [-1, 1]){
          put("bow", chain(L, M.at(0, -13 * sy, -2 * sx), M.ry(q > 0 ? .22 : Math.PI - .22), M.rz(-.42), M.at(0, 0, 0, 40 * sx, 44 * sy, 40 * sx)), RIBBON, { gloss: .6 });
          put("tail", chain(L, M.at(0, -11 * sy, -6 * sx), M.ry(q > 0 ? .5 : Math.PI - .5), M.rz(.10), M.rx(-.5), M.at(0, 0, 0, 34 * sx, 40 * sy, 34 * sx)), RIBBON, { gloss: .5 });
        }
        put("ball", chain(L, M.at(0, -14 * sy, -4 * sx, 8 * sx, 7.4 * sy, 8 * sx)), mix(RIBBON, [1, .7, .1], .3), { gloss: .55 });
      }

      /* who was in it */
      const him = world.querySelector(".newcomer .friend"); if(him) st.friend(him, zc, { free: .5 });
      const mum = world.querySelector(".mum .friend"); if(mum) st.friend(mum, zc - D / 2, { on: G });      /* level with the front of the box, or the floor hides its feet */
      const pic = world.querySelector(":scope > .pic");
      if(pic){ const q = st.rect(pic), im = pic.querySelector("svg"), d = im ? st.drawing("w" + pic.innerHTML.length, im.innerHTML, "-30 -24 160 140") : st.emoji(pic.textContent), zp = zc - D * .2, kp = st.k(zp); st.picture(d, st.wx(q.cx, zp), st.wy(q.cy, zp), zp, q.w / 100 * kp); }

      /* stars out of the box, once */
      if(open && !st.calm && off < 1.9) for(let i = 0; i < 20; i++){
        const q = dice(i + 60), a = (q() - .5) * 2.5, v = 1.5 + q() * 1.1, g = off * 1.05, x = X + 60 * sx + Math.sin(a) * v * g * p * k * .72, y = Y + 40 * sy - (Math.cos(a) * v * g - 1.35 * g * g) * p * k * .95, fade = clamp((1.9 - off) * 2, 0, 1), s2 = (3.2 + q() * 3) * sx * fade;
        if(y < G) put("star", chain(M.at(x, y, zc + (.15 + q() * .8) * D), M.rz(off * 3 + i), M.ry(off * 4 + i), M.at(0, 0, 0, s2)), rgb(["#ffd44d", "#ef6f8a", "#5aa9c9", "#7cc06f"][i % 4]), { gloss: .5, glow: .2 });
      }
    }
  };
}
