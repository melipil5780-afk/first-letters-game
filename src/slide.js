/* The word slide: the sounds of a word run into each other.
 *
 * Two letters he has mastered, or three, stand in a row, and above them is a slide. He slides the
 * sheep down it with his finger, and she says the word as slowly as he goes: "sssuuunnn".
 * It is one sound turning into the next and never three with gaps between them: children who
 * were taught to run the sounds together could then read new words far better than children who
 * were taught to say them one by one (docs/how-children-learn.md).
 *
 * At the bottom the letters move together and are a word. "Now you say it!", and there is time
 * for him to do that, and only then does she say it, and there it is: a sun. The picture always comes
 * last. If it were there before, he would look at the picture and not at the letters.
 *
 * It only goes forwards, and nothing in it can be wrong. A tap goes one letter further. If he does nothing, it
 * is done for him once, and then it is his turn. Her voice follows his finger: stretch.js.
 */
import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as W from "./words.js";
import { friend, picture } from "./art.js";
import { yourTurn, LISTENS } from "./tell.js";
import { hands } from "./choose.js";
import { garden, spell } from "./garden.js";
import { M, chain, shape, rgb, mix, real } from "./stage.js";

const MANY = 3, QUICKEST = .95 /* seconds for a word, however fast his finger is */, SHOWN = 2.5 /* and when it goes by itself */, WAITS = 5;
/* how the slide goes down: 0 at the top, 1 at the bottom */
const down_ = u => .30 * u + .70 * (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, u)))) / 2;

export function makeSlide(app){
  const world = app.$("#slide"), { make, touch, put, hop, bounce } = hands(app, world);
  let life = 0, phase = "", word = "", used = [], n = 0, letters = [], sheep = null, pic = null, bench = null, chute = null, geo = null, hue = 0;
  let gl = null, mute = false, goal = 0, cur = 0, at = -1, touched = false, showing = false, shows = 0, idle = 0, back = 0, drag = null, shut = () => {}, solid = null, raf = 0, was = 0, rt = 0, seen = "";
  const here = me => me === life, rec = w => V.has("slow-" + w) && V.wordClip(w);

  function lay(){
    const w = world.clientWidth, h = world.clientHeight, wide = w > h * 1.15; seen = w + "x" + h;
    geo = wide ? { x0: w * .13, x1: w * .87, y0: h * .24, y1: h * .50, foot: h * .60, line: h * .915, w: Math.min(h * .30, w * .18), pet: Math.min(h * .25, w * .13), pic: { x: w * .86, y: h * .915, w: Math.min(h * .30, w * .16) } }      /* what it says: on the bench, after the word. It was squeezed in under the slide */
      : { x0: w * .16, x1: w * .84, y0: h * .365, y1: h * .535, foot: h * .64, line: h * .90, w: Math.min(w * .285, h * .17), pet: Math.min(w * .20, h * .13), pic: { x: w * .335, y: h * .725, w: Math.min(w * .32, h * .17) } };
    Object.assign(geo, { W: w, H: h, wide });
  }
  const where = u => ({ x: geo.x0 + (geo.x1 - geo.x0) * u, y: geo.y0 + (geo.y1 - geo.y0) * down_(u) });
  /* one letter under each part of the slide; and then all together, as close as they are in a word */
  const spot = (i, together) => { const o = spell(word)[i], drop = o.drop / 130 * geo.w * 1.3; return { x: together ? geo.W / 2 + o.x / 100 * geo.w * 1.04 : where((i + .5) / word.length).x, y: geo.line + drop, w: geo.w, h: geo.w * 1.3 }; };
  function clear(){ gl && gl.stop(); gl = null; drag = null; for(const e of [...world.children]) if(!e.classList.contains("real3d")) e.remove(); letters = []; sheep = pic = bench = chute = null; }

  function begin(){
    clear(); lay(); n = 0; used = []; hue = [4, 205, 268, 145][Math.random() * 4 | 0];
    chute = make("div", "chute", ""); sheep = put(make("div", "pet", '<span class="pic">🐑</span>'), { ...where(0), w: geo.pet }); bench = make("div", "bench"); draw(); turn(true);
  }
  function draw(){
    const p = Array.from({ length: 25 }, (_, i) => where(i / 24)), d = "M" + p.map(q => q.x.toFixed(1) + " " + q.y.toFixed(1)).join("L"); chute.innerHTML = `<svg viewBox="0 0 ${geo.W} ${geo.H}"><path d="M${geo.x0} ${geo.y0}V${geo.foot}M${geo.x1} ${geo.y1}V${geo.foot}" stroke="#ffc93a" stroke-width="8"/><path d="${d}" fill="none" stroke="#dd5347" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    Object.assign(bench.style, { left: geo.x0 - geo.w * .8 + "px", width: geo.x1 - geo.x0 + geo.w * 1.6 + "px", top: geo.line + "px", height: geo.w * .34 + "px" });
  }

  /* ---------- a word ---------- */
  async function turn(first){
    const me = life; phase = "set"; word = W.sliding(app.mine, used, rec); used.push(word); cur = goal = 0; at = -1; touched = showing = mute = false; shows = 0; idle = 0;
    const hues = [hue, (hue + 130) % 360, (hue + 245) % 360]; hue = (hue + 67) % 360;
    letters = [...word].map((c, i) => { const b = make("div", "cand pick", friend(c, hues[i])); b.style.animationDelay = i * 110 + "ms"; return put(b, spot(i)); });
    if(!first){ back = .001; S.hop(); } await Promise.all([V.wait(app.reduced ? 100 : 700), V.getReady("slow-" + word, "word-" + word)]); if(!here(me)) return; back = 0; phase = "go";
    if(first && V.has("slide-go")) V.say("slide-go");
  }
  /* his finger. However it is moved, the sheep only goes forwards, and never faster than a word can be said */
  world.addEventListener("pointerdown", e => {
    e.preventDefault(); if(phase === "done" || phase === "set") return V.reactIfQuiet("tickle"); if(phase !== "go") return;
    drag = { id: e.pointerId, x: e.clientX, far: e.clientX, moved: false, from: goal }; touched = true; showing = false; goal = Math.min(goal, cur + .15); idle = 0; bounce(sheep);
  });
  window.addEventListener("pointermove", e => {
    if(!drag || e.pointerId !== drag.id || phase !== "go") return;
    if(Math.abs(e.clientX - drag.x) > 9) drag.moved = true;
    if(drag.moved && e.clientX > drag.far){ goal = Math.min(word.length, goal + (e.clientX - drag.far) / (geo.x1 - geo.x0) * word.length * 1.08); drag.far = e.clientX; idle = 0; }
    else if(e.clientX < drag.far - 30) drag.far = e.clientX + 30;      /* back again, and forwards: he goes on from where it is */
  });
  for(const up of ["pointerup", "pointercancel"]) window.addEventListener(up, e => {
    if(!drag || e.pointerId !== drag.id) return; const tap = !drag.moved && up === "pointerup"; drag = null; if(phase === "go" && tap) goal = Math.min(word.length, Math.floor(Math.max(goal, cur) + 1.02));
  });

  function step(t){
    raf = requestAnimationFrame(step); const dt = Math.min(.05, was ? (t - was) / 1000 : 0); was = t; if(!sheep) return;
    if(phase === "set" && back){ back = Math.min(1, back + dt / .62); const a = where(1), b = where(0); move(a.x + (b.x - a.x) * back, a.y + (b.y - a.y) * back - Math.sin(back * Math.PI) * geo.H * .10); return; }
    if(phase !== "go" || document.hidden) return;
    if(!showing && !drag && cur >= goal && !V.talking()){ idle += dt; if(idle > WAITS){ showing = true; idle = 0; } }
    const N = word.length; if(showing) goal = Math.min(N, goal + dt * 3 / SHOWN);
    const go = Math.min(goal - cur, dt * 3 / QUICKEST);
    if(go > .0004){
      if(!gl && !mute){ V.hush(); gl = V.glide("slow-" + word, N); mute = !gl; }
      cur += go; gl && gl.go(cur); const i = Math.min(N - 1, Math.floor(cur)); if(i !== at){ at = i; letters.forEach((b, k) => b.classList.toggle("now", k === i)); bounce(letters[i]); if(mute) S.tick(i); }
    } else gl && gl.still();
    const p = where(cur / N); move(p.x, p.y); if(cur > N - .005) landed();
  }
  const move = (x, y) => put(sheep, { x, y, w: geo.pet });

  async function landed(){
    const me = life; phase = "down"; letters.forEach(b => b.classList.remove("now")); await V.wait(180); if(!here(me)) return; gl && gl.stop(); gl = null; S.flump(); bounce(sheep);
    /* he has only watched. Up again, and it is his turn: but it is never done for him twice before he has the word */
    if(!touched && shows++ === 0){ await V.wait(700); if(!here(me)) return; if(mute) await V.say("slow-" + word); if(!here(me)) return; phase = "set"; back = .001; S.hop(); await V.wait(app.reduced ? 60 : 660); if(!here(me)) return; back = 0; cur = goal = 0; at = -1; showing = false; idle = 0; phase = "go"; return; }
    phase = "done"; app.mine.round++; if(mute){ await V.say("slow-" + word); if(!here(me)) return; }
    S.hop(); await Promise.all(letters.map((b, i) => hop(b, spot(i, true), 460, 0))); if(!here(me)) return; S.clunk(); letters.forEach(bounce);
    /* his turn: once she says so, and after that there is simply time for it */
    if(n === 0) await yourTurn(world, () => here(me)); else await V.wait(LISTENS * .6); if(!here(me)) return;
    pic = put(make("div", "shown", picture(word)), geo.pic); S.sparkle(); W.slid(app.mine, word); app.save();
    await V.say(() => { letters.forEach(bounce); bounce(pic); }, V.wordClip(word)); if(!here(me)) return; await V.wait(app.reduced ? 300 : 1100); if(!here(me)) return;
    while(document.hidden && here(me)) await V.wait(400); if(!here(me)) return;
    if(++n < MANY){ for(const e of [...letters, pic]){ e.classList.add("away"); setTimeout(() => e.remove(), 380); } pic = null; return turn(false); }
    for(let i = 0; i < 3 && here(me); i++){ S.hop(); for(const e of [sheep, pic, ...letters]) bounce(e); await V.wait(520); } await V.wait(300);
    if(here(me)){ phase = "end"; app.roundOver("slide"); }
  }

  app.$("#slideAgain").addEventListener("click", () => { if(phase === "go" && !drag && cur >= goal){ showing = true; idle = 0; } else if(phase === "done" && pic && !V.talking()) V.say(V.wordClip(word)); });
  window.addEventListener("resize", () => { if(app.current !== "slide") return; clearTimeout(rt); rt = setTimeout(() => {
    if(app.current !== "slide" || !sheep || seen === world.clientWidth + "x" + world.clientHeight) return; lay(); draw(); letters.forEach((b, i) => put(b, spot(i, phase === "done"))); if(pic) put(pic, geo.pic); const p = where(phase === "go" || phase === "set" ? cur / word.length : 1); move(p.x, p.y);
  }, 220); });

  /* ---------- the picture ---------- */
  const PAINT = [["#e2574c", "#ffc93a"], ["#3f97d6", "#ff8f5c"], ["#8f74d8", "#ffd23f"], ["#3fae8c", "#ff7f9a"]].map(p => p.map(rgb));
  function scene(){
    const G = garden(11, { trees: [[[.93, .225, .36], [.05, .23, .30], [.56, .20, .22]], [[.035, .40, .40], [.965, .38, .42], [.60, .235, .22]]] }), clearing = (x, y) => y > .62 || x > .06 && x < .94 && y > .52; let st, made = "", tip = 0;
    return { size(s){ st = s; }, frame(s){
      st = s; G.tint = world.dataset.yard | 0; G.begin(st, clearing); if(!geo || !sheep) return;
      const [A, B] = PAINT[(world.dataset.paint | 0) % 4], z = G.at(geo.W / 2, geo.foot)[1], k = G.k(z), T = G.things, S1 = geo.pet * k, D = S1 * (geo.wide ? .34 : .44), P = u => { const q = where(u); return [st.wx(q.x, z), st.wy(q.y, z)]; }, O = { gloss: .55 };
      /* two rails and the floor between them, all in one piece for this size of screen */
      const key = [geo.W, geo.H].join("x"), N = 36, pts = Array.from({ length: N + 1 }, (_, i) => P(i / N)), [ox, oy] = pts[0], more = [[-S1 * .42, 0], ...pts.map(([x, y]) => [x - ox, y - oy]), [pts[N][0] - ox + S1 * .55, pts[N][1] - oy + S1 * .02]];
      if(made !== key) made = key; const rail = st.mesh("chute-" + key, () => shape.tube(more.map(([x, y]) => [x / S1, y / S1, 0]), .062, 8));
      for(const e of [-1, 1]) st.put(rail, M.at(ox, oy - S1 * .15, z + e * D, S1), A, O);
      for(let i = 0; i < more.length - 1; i++){ const [a, b] = [more[i], more[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), t = chain(M.at(ox + (a[0] + b[0]) / 2, oy + (a[1] + b[1]) / 2, z), M.rz(Math.atan2(b[1] - a[1], b[0] - a[0]))); st.put(T.m("box"), chain(t, M.at(0, S1 * .02, 0, len * 1.16, S1 * .05, D * 2)), mix(A, [1, 1, 1], .30), O); for(const e of [-1, 1]) st.put(T.m("box"), chain(t, M.at(0, -S1 * .06, e * D, len * 1.16, S1 * .18, S1 * .035)), mix(A, [1, 1, 1], .12), O); }
      /* what holds it up, and the ladder */
      for(const u of [-.035, .5, 1.02]) for(const e of [-1, 1]){ const [x, y] = P(Math.max(0, Math.min(1, u))), X = x + (u < 0 ? -S1 * .36 : u > 1 ? S1 * .36 : 0); st.put(T.m("pin"), M.at(X, G.y, z + e * D * .92, S1 * .045, G.y - y - S1 * .10, S1 * .045), B, O); st.touch(X, G.y - 3, z + e * D * .92, S1 * .12, .35, .8); }
      { const X = ox - S1 * .36, h = G.y - oy, m = Math.max(3, Math.round(h / (S1 * .30))); for(let i = 1; i < m; i++) st.put(T.m("pin"), chain(M.at(X, G.y - h * i / m, z + D * .92), M.rx(-Math.PI / 2), M.at(0, 0, 0, S1 * .038, D * 1.84, S1 * .038)), mix(B, [1, 1, 1], .25), O); }
      /* the sheep, on its seat */
      const r = st.rect(sheep), x = st.wx(r.cx, z), y = st.wy(r.b, z), u = Math.max(0, Math.min(1, (r.cx - geo.x0) / (geo.x1 - geo.x0))), a = where(Math.max(0, u - .02)), b = where(Math.min(1, u + .02)), riding = phase === "go" || phase === "down", want = riding ? -Math.atan2(b.y - a.y, b.x - a.x) * .8 : 0; tip += (want - tip) * (st.calm ? 1 : .2);
      G.K.sheep(x, y - S1 * (.05 + Math.abs(tip) * .16), z, S1 * 1.15, .42, tip, riding && cur > .02 && cur < word.length - .02 ? .8 : 0, 0, world.classList.contains("listens") ? .25 : 0);
      /* a bench for the letters: a tail hangs down in front of it */
      const zb = G.at(geo.W / 2, geo.line + geo.w * .34)[1], kb = G.k(zb), top = st.wy(geo.line, zb), wb = (geo.x1 - geo.x0 + geo.w * 1.5) * kb, cx = st.wx(geo.W / 2, zb), hb = G.y - top, deep = geo.w * kb * .55, W1 = rgb("#c98f4e");
      for(let i = 0; i < 3; i++) st.put(T.m("soft"), M.at(cx, top + hb * .16, zb + deep * (.24 + i * .34), wb, hb * .30, deep * .31), mix(W1, [1, .9, .7], i * .12), { gloss: .15 }); for(const e of [-.40, .40]) st.put(T.m("soft"), M.at(cx + e * wb, G.y - hb * .36, zb + deep * .6, hb * .5, hb * .72, deep * .8), mix(W1, [0, 0, 0], .22), { gloss: .1 }); st.touch(cx, G.y - 3, zb + deep * .5, wb * .5, .30, .22);
      for(const e of letters) G.who(e, { z: zb, on: top });
      for(const e of world.querySelectorAll(".cand.away")) if(!letters.includes(e)) G.who(e, { z: zb, on: top });
      for(const e of world.querySelectorAll(".shown")) G.pic(e, geo.wide ? { z: zb, on: top } : {});
    } };
  }

  return { api: { get word(){ return word; }, get phase(){ return phase; }, get cur(){ return cur; }, get x0(){ return geo.x0; }, get x1(){ return geo.x1; }, get letters(){ return letters; } },
    enter(){ life++; app.show("slide"); app.wear("slide", world); begin(); cancelAnimationFrame(raf); was = 0; raf = requestAnimationFrame(step); shut(); shut = real(app, "slide", world, solid || (solid = scene())); },
    freeze(){ V.hush(); gl && gl.stop(); gl = null; drag = null; goal = Math.min(goal, cur); showing = false; },
    thaw(){ idle = 0; mute = false; },
    leave(){ shut(); shut = () => {}; cancelAnimationFrame(raf); life++; phase = ""; clear(); }
  };
}
/* The slow word by itself, one letter lighting after another as she comes to it. For when he is stuck on a word in the
   mail. light(i): which one it is just now, -1 for none. True if it was said to the end */
export async function along(word, light, still){
  const N = word.length, g = V.glide("slow-" + word, N);
  if(!g){ const line = V.has("slow-" + word); if(!line) return true; const t = [0, 420, 840].slice(0, N).map((ms, i) => setTimeout(() => still() && light(i), ms)); await V.say(line); t.forEach(clearTimeout); light(-1); return still(); }
  const all = g.at.reduce((a, b) => a + b, 0), slow = Math.max(1, N / 2 / all); let p = 0, was = performance.now();
  while(still() && p < N && V.gliding(g)){ const now = performance.now(), i = Math.min(N - 1, Math.floor(p)); light(i); p = Math.min(N, p + (now - was) / 1000 / (g.at[i] * slow)); was = now; g.go(p); await V.wait(16); }
  light(-1); const done = p >= N; await V.wait(160); g.stop(); return done && still();
}
