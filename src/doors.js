/* Who's hiding, for real: a wall with four, six or eight doors in it that swing right out
 * towards him, and a little lit room behind each one. The doors, the friends and the pictures
 * are where the page has them (see stage.js), and when the page slides its doors along, he is
 * walking down a long hallway to the next ones.
 */
import { M, chain, shape, rgb, mix, clamp } from "./stage.js";

/* the doors, the wall round them, and what is painted on them: one for each look (change.js) */
const WOOD = "#bd8145", GREEN = "#5aa855", BLUE = "#3b86b8", ORANGE = "#ee7d49", PURPLE = "#8a68c4", PINK = "#e0668a", TEAL = "#35a39a", YELLOW = "#e9a92f";
/* every door on a wall is another colour, "behind the green one", so there is something to remember it by */
const PAINTS = [[WOOD, GREEN, BLUE, ORANGE, PINK, YELLOW, PURPLE, TEAL], [BLUE, ORANGE, PURPLE, GREEN, YELLOW, TEAL, WOOD, PINK], [PINK, TEAL, YELLOW, PURPLE, GREEN, ORANGE, BLUE, WOOD]];
/* the same for the simple pictures: the door, and its darker edge */
export const paint = (look, i) => { const c = PAINTS[look % PAINTS.length][i % 8]; return [c, "#" + [1, 3, 5].map(k => Math.round(parseInt(c.slice(k, k + 2), 16) * .76).toString(16).padStart(2, "0")).join("")]; };
const WALLS = ["#f7cf8d", "#a5d8bb", "#a3cdea", "#f3bcc4"];
const TRIM = rgb("#fff8ea"), BRASS = rgb("#f6c945"), ROOM = ["#ffe6b8", "#fbd9e2", "#dceefa", "#e2f3d6"];

/* the outline of a doorway: round at the top, w wide and h high, its foot at y 0 */
export function outline(w, h, r, inn = 0, n = 9){
  const o = [], W = w / 2 - inn, T = -h + inn, R = Math.max(1, r - inn);
  for(const [cx, a0] of [[-W + R, Math.PI], [W - R, 1.5 * Math.PI]]) for(let i = 0; i <= n; i++){ const a = a0 + i / n * Math.PI / 2; o.push([cx + Math.cos(a) * R, T + R + Math.sin(a) * R]); }
  o.push([W, -inn], [-W, -inn]); return o;                        /* round the way of a clock, from the left side */
}
const flat = (tris, z = 0) => { const o = []; for(const t of tris) for(const p of t) o.push(p[0], p[1], z, 0, 0, -1); return o; };

export function hallway(world){
  let st, made = "", swing = new WeakMap(), cell = null;
  const m = (n, f) => st.mesh("door-" + n, f);
  const parts = {
    ball: () => shape.ball(8), block: () => shape.box(1, 1, 1, .08), soft: () => shape.box(1, 1, 1, .2), step: () => shape.box(1, 1, 1, .035),
    sill: () => shape.box(1, 1, 1, .12), back: () => flat([[[-1, -1], [1, -1], [1, 1]], [[-1, -1], [1, 1], [-1, 1]]]),
    floor: () => { const o = []; for(const p of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) o.push(p[0], 0, p[1], 0, -1, 0); return o; }
  };
  const put = (n, at, col, o) => st.put(m(n, parts[n]), at, col, o);

  function lay(doors){
    const rs = doors.map(d => ({ x: d.offsetLeft, y: d.offsetTop, w: d.offsetWidth, h: d.offsetHeight })), { w, h } = rs[0], r = Math.min(w * .44, h * .36), W = st.W, H = st.H;
    cell = { rs, w, h, r };
    /* the wall, with the doorways cut out of it: every cell is a rectangle less its arch */
    const cols = [...new Set(rs.map(q => q.x))].sort((a, b) => a - b), rows = [...new Set(rs.map(q => q.y))].sort((a, b) => a - b), tris = [], far = Math.max(900, W * 1.4);      /* the hallway goes on, both ways */
    const X = [-far, ...cols.slice(1).map((x, i) => (x + cols[i] + w) / 2), W + far], Y = [-far, ...rows.slice(1).map((y, i) => (y + rows[i] + h) / 2), H + far];
    for(const q of rs){
      const i = cols.indexOf(q.x), j = rows.indexOf(q.y), x0 = X[i], x1 = X[i + 1], y0 = Y[j], y1 = Y[j + 1], o = outline(w, h, r).map(p => [p[0] + q.x + w / 2, p[1] + q.y + h]), n = o.length - 2, half = n / 2;
      const fan = (c, a, b) => { for(let k = a; k < b; k++) tris.push([c, o[k], o[k + 1]]); };
      fan([x0, y0], 0, half - 1); fan([x1, y0], half, n - 1); tris.push([[x0, y0], o[half - 1], [x1, y0]], [o[half - 1], o[half], [x1, y0]]);
      const br = o[n], bl = o[n + 1]; tris.push([[x1, y0], o[n - 1], [x1, y1]], [o[n - 1], br, [x1, y1]], [[x0, y0], o[0], [x0, y1]], [o[0], bl, [x0, y1]], [bl, br, [x1, y1]], [bl, [x1, y1], [x0, y1]]);
    }
    st.remesh("door-wall", () => flat(tris));
    const deep = w * .62, edge = outline(w, h, r), t = [];
    /* the inside of a doorway: its arch carried back to the far wall */
    for(let i = 0; i < edge.length; i++){ const a = edge[i], b = edge[(i + 1) % edge.length]; t.push([[...a, 0], [...b, 0], [...b, deep]], [[...a, 0], [...b, deep], [...a, deep]]); }
    st.remesh("door-inside", () => { const o = []; for(const [a, b, c] of t){ const u = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...u) || 1; for(const p of [a, b, c]) o.push(...p, -u[1] / l, u[0] / l, 0); } return o; });
    const line = outline(w, h, r, -w * .012); line.pop(); line.pop(); const path = [[line[0][0], 0, 0], ...line.map(p => [...p, 0]), [line[line.length - 1][0], 0, 0]];
    st.remesh("door-frame", () => shape.tube(path, w * .034, 10));
    /* the door itself, hung by its left side */
    const gap = w * .012, leaf = outline(w, h, r, gap).map(p => [p[0] + w / 2, p[1]]), thick = w * .075;
    st.remesh("door-leaf", () => shape.slab(leaf, thick, w * .018));
    const top = h * .50, win = outline(w * .62, top * .72, Math.min(r * .74, w * .29)).map(p => [p[0] + w / 2, p[1] - h * .43]);
    st.remesh("door-glass", () => shape.slab(win, thick * 1.04, w * .008)); st.remesh("door-sash", () => shape.slab(win.map(p => [(p[0] - w / 2) * 1.12 + w / 2, (p[1] + h * .43 + top * .36) * 1.10 - h * .43 - top * .36]), thick * 1.20, w * .014));
    const low = [[-.31, 0], [-.31, -.27], [.31, -.27], [.31, 0]].flatMap(([x, y], i) => { const cx = x * w + (x < 0 ? 1 : -1) * w * .03, cy = y * h + (y < 0 ? 1 : -1) * w * .03, a0 = [Math.PI / 2, Math.PI, 1.5 * Math.PI, 0][i]; return [0, .5, 1].map(k => [cx + w / 2 + Math.cos(a0 + k * Math.PI / 2) * w * .03, cy - h * .09 + Math.sin(a0 + k * Math.PI / 2) * w * .03]); });
    st.remesh("door-panel", () => shape.slab(low, thick * 1.26, w * .022));
    made = [W, H, w, h, doors.length].join();
  }

  return {
    size(s){ st = s; made = ""; },
    frame(s, dt){
      st = s; const { W, H } = st, hall = world.querySelector(".hall"), doors = [...world.querySelectorAll(".door")]; if(!doors.length) return;
      const dx = st.dx = st.rect(hall).x;                         /* sliding along to the next ones */
      if(made !== [W, H, doors[0].offsetWidth, doors[0].offsetHeight, doors.length].join()) lay(doors);
      const { w, h, r } = cell; st.F = Math.hypot(W, H) * 1.05; st.cx = W * .5 + (st.calm ? 0 : Math.sin(st.t * .22) * W * .03); st.cy = H * .46;
      st.room = 1; st.sky = [[.95, .82, .60], [.98, .88, .68], [1, 1, 1]]; st.orb = [W * .4, H * .3, 0, 0]; st.fog = [1, 1, 1, 0];
      st.sun = [-.34, -.52, -.78]; st.sunC = [.90, .84, .72]; st.skyC = [.60, .60, .62]; st.gndC = [.52, .48, .42]; st.unit = Math.min(w, h) * .8; st.soft = 1.6;
      st.look = { c: [W / 2, H / 2, w * .2], w: W * .72, h: H * .74, d: st.F * 1.6 };
      const look = world.dataset.doors | 0, mark = world.dataset.step | 0, PAINT = PAINTS[look], wall = o => ({ kind: 8, gloss: .03, ...o });
      st.put(st.mesh("door-wall"), M.at(0, 0, 0), rgb(WALLS[world.dataset.wall | 0]), wall({ cast: true }));
      put("block", M.at(st.cx - dx, H * 1.0, -w * .03, W * 1.6, 22, w * .10), rgb("#c98f52"), { gloss: .3 });

      doors.forEach((el, i) => {
        const q = cell.rs[i], x = q.x + w / 2, foot = q.y + h, col = +el.dataset.hue || 0, room = rgb(ROOM[col % 4]), deep = w * .62, open = el.classList.contains("open");
        let a = swing.get(el); if(!a) swing.set(el, a = { a: 0, v: 0, k: 0 });
        /* it swings like something with weight: past where it stops, and back */
        if(st.calm || !dt) a.a = open ? 1 : 0; else { a.v += ((open ? 1 : 0) - a.a) * 95 * dt - a.v * (open ? 8.5 : 13) * dt; a.a += a.v * dt; if(a.a < 0){ a.a = 0; a.v *= -.25; } }
        a.k = el.classList.contains("knock") ? a.k + dt : 0; const rattle = a.k && !st.calm ? Math.abs(Math.sin(a.k * 21)) * .075 * Math.max(0, 1 - a.k / .7) : 0;

        st.put(st.mesh("door-inside"), M.at(x, foot, 0), mix(room, [1, 1, 1], .2), wall({ glow: .30 })); put("back", M.at(x, foot - h / 2, deep, w / 2, h / 2, 1), room, wall({ glow: .42 }));
        const f = el.querySelector(".friend"), back = el.querySelector(".back");
        if(f){
          const z = w * .20, fy = back.offsetTop + f.clientTop, rf = st.rect(f), base = { top: parseFloat(getComputedStyle(f).top) || 0 };
          /* something for it to stand on, just under its feet */
          const bh = f.getBoundingClientRect ? parseFloat(getComputedStyle(f).height) : rf.h, feet = q.y + 5 + base.top + bh * 126 / 130, y = Math.min(foot - 2, feet);
          const top = st.wy(y, z); put("step", M.at(x, (top + foot) / 2 + w * .02, w * .36, w * 1.02, Math.max(6, foot - top + w * .04), w * .60), mix(rgb("#d9a262"), room, .25), { gloss: .15, glow: .10 });
          if(a.a > .02 || rattle) st.friend(f, z, { free: .8, on: top });
          put("sill", M.at(x, foot + w * .022, -w * .035, w * 1.05, w * .050, w * .13), TRIM, { gloss: .4, glow: .10 });
          const pic = back.querySelector(".pic");
          /* what the word is, stood on the same shelf a little in front. It used to hang in the air before it */
          if(pic && a.a > .02 && el.classList.contains("told")){      /* not before she says the word: until then the letter is all there is to go by */
            const rp = st.rect(pic), im = pic.querySelector("svg"), d = im ? st.drawing("w" + pic.innerHTML.length, im.innerHTML, "-30 -24 160 140") : st.emoji(pic.textContent), zp = w * .10, unit = rp.w / 100 * .9 * st.k(zp), px = st.wx(rp.cx + rp.w * .02, zp) - dx;
            if(unit > .02){ st.picture(d, px + dx, top - unit * 37, zp, unit); st.touch(px, top, zp + 2, unit * 44, .55); }
          }
        }
        const frame = TRIM; st.put(st.mesh("door-frame"), M.at(x, foot, 0), frame, { gloss: .4, glow: .18 });

        /* hung on the side nearer the edge of the screen, so an open door never stands in front of a letter. One
           with a neighbour on that side opens until he sees only its edge, or it would stand in front of theirs */
        const right = x > W * .5 + w * .3, side = right ? -1 : 1, outer = right ? q.x + w * 1.5 > W : q.x < w * .5, turn = (outer ? 1.85 : Math.atan2(st.F, Math.abs(W / 2 - (x - side * w / 2))) + .02) * a.a + rattle, t = chain(M.at(x - side * w / 2, foot, -w * .012), M.ry(side * turn), M.at(0, 0, 0, side, 1, 1));
        const kn = Math.min(w * .052, h * .046), c = rgb(PAINT[col]), wood = PAINT[col] === WOOD ? { kind: 3, a: 0, b: 1.6 / w, gloss: .25 } : { gloss: .45 };
        st.put(st.mesh("door-leaf"), t, c, wood); st.put(st.mesh("door-sash"), t, mix(c, [1, 1, 1], .30), { ...wood, kind: 0 }); st.put(st.mesh("door-glass"), chain(t, M.at(0, 0, 0, 1, 1, 1.22)), mix(c, [1, 1, .94], .80), { gloss: .9, glow: .12 }); st.put(st.mesh("door-panel"), t, mix(c, [1, 1, 1], .12), wood);
        /* on the panel: nothing, a flower, or a row of spots */
        if(mark){ const cy = -h * .09 - h * .135, z = -w * .055, q = Math.min(w * .062, h * .042), light = mix(c, [1, 1, .94], .82), D = (x, y, k, col) => put("ball", chain(t, M.at(w / 2 + x, cy + y, z, k, k, w * .022)), col, { gloss: .5, cast: false });
          if(mark === 1){ for(let i = 0; i < 6; i++) D(Math.cos(i * 1.0472) * q * 1.12, Math.sin(i * 1.0472) * q * 1.12, q * .66, light); D(0, 0, q * .62, BRASS); } else for(const x of [-1, 0, 1]) D(x * w * .19, 0, q * .92, x ? light : BRASS); }
        for(const e of [-1, 1]){ put("ball", chain(t, M.at(w * .885, -h * .42, e * (w * .04 + kn * .9), kn)), BRASS, { gloss: .9 }); put("ball", chain(t, M.at(w * .885, -h * .42, e * w * .042, kn * .9, kn * .9, kn * .4)), BRASS, { gloss: .8 }); }
        for(const y of [.22, .74]) put("soft", chain(t, M.at(w * .03, -h * y, -w * .036, Math.min(w * .05, h * .06), h * .085, w * .035)), BRASS, { gloss: .8 });
      });
    }
  };
}
