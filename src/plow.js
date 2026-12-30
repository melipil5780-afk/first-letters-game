/* The snow plow: how a letter is made.
 *
 * The other games ask him which letter it is. This one is about its shape: where it begins,
 * which way it goes, and what it is put together from. A letter is a road, the snow has
 * buried it, and he drives the plow along it with his finger.
 *
 *   - to find it: two or three of them stand in the snow and she asks for one, by the same
 *     rules as the bubbles (ask.js). So he picks it out by its name before he makes it;
 *   - flump: it hops into the middle, and a heap of snow comes down on it;
 *   - to dig it out: the plow goes along the lines of the letter in the order and direction
 *     they are written (roads.js). It can't leave the road or go the wrong way, so what his
 *     hand does is always the letter. His finger only has to be somewhere near;
 *   - it pops up and tells him its name, its sound and its word.
 *
 * Nothing in the snow can go wrong. A finger that is ahead pulls the plow along, a tap
 * moves it on a bit, and if he waits it sets off by itself for a moment to show him.
 * The help fades: a new letter has arrows all the way along it and a deep dip in the snow,
 * one he knows well has neither until he waits, so he has to think where it goes.
 *
 * Every letter he digs out is another ball for the snowman. Three, and it is finished, and
 * that was a round.
 */
import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as L from "./learn.js";
import { makeAsk } from "./ask.js";
import { friend, jiggle, suitFor, HUES, GLYPH, lineOf, listening } from "./art.js";
import { tell, sayIt } from "./tell.js";
import { real, stageNow } from "./stage.js";
import { snowfield, COATS } from "./snow.js";
import { funny, play } from "./silly.js";
import { road, pull, guide, AHEAD } from "./road.js";

const MANY = 3;                       /* letters to a round: a snowman has three balls */
const HOP = 620, FALL = 850;          /* in the air; and how long the snow takes to come down */
const TAP = 13, SPEED = 135, BLADE = 25;
const DOTS = 2.4;                     /* dots to a unit, in the picture of what he has cleared */

export function makePlow(app){
  const world = app.$("#plow"), ask = listening(app.$("#plowAsk"));
  let life = 0, phase = "", hues = 0, geo = null, seen = "";
  let picks = [], out = [], plot = null, man = null;
  let target = null, last = null, sound = false, live = false, unanswered = 0, joke = "";
  const q = makeAsk(app, V.mayStop);
  let askT = 0, idleT = 0, shows = 0, voice = null, raf = 0, was = 0;
  const fingers = new Set();

  /* the letter in the snow, and the plow. snow.js reads these, and so does draw() */
  let job = null;
  const truck = { x: 0, y: 0, a: 0, up: 0, blade: 1, run: 0, trip: null, wag: 0 };
  const mask = document.createElement("canvas"), mg = mask.getContext("2d");
  mask.width = Math.round(GLYPH.w * DOTS); mask.height = Math.round(GLYPH.h * DOTS);
  let wiped = 0;

  const here = me => me === life;
  const later = (f, ms) => { const me = life; return setTimeout(() => { if(here(me)) f(); }, ms); };
  const make = (tag, cls, html = "") => { const e = document.createElement(tag); if(tag === "button") e.type = "button"; e.className = cls; e.innerHTML = html; world.appendChild(e); return e; };
  const touch = (el, f) => el.addEventListener("pointerdown", e => { e.preventDefault(); if(f(e) !== false) e.stopPropagation(); });

  /* ---------- where everything goes ---------- */
  function lay(){
    const W = world.clientWidth, H = world.clientHeight, wide = W > H * 1.15; seen = W + "x" + H;
    const foot = wide ? 0 : Math.min(H * .19, W * .42), w = wide ? Math.min(W * .50, H * .95, 720) : Math.min(W * .92, (H - foot) * .92 / 1.3, 700), k = w / GLYPH.w;
    const mid = wide ? H * .5 : (H - foot) * .54;             /* the letter itself is from 32 to 122 in its box */
    geo = { W, H, wide, foot, w, k, x: (W - w) / 2, y: mid - 77 * k };
    geo.man = wide ? { x: W * .875, y: H * .95, s: Math.min(H * .52, W * .24) } : { x: W * .83, y: H - foot * .10, s: foot * 1.12 };
    geo.park = wide ? { x: W * .13, y: H * .16, a: 0 } : { x: W * .655, y: H * .105, a: Math.PI };
  }
  function seat(i, n){
    const { W, H, wide, foot } = geo, x0 = wide ? W * .19 : 0, wd = wide ? W * .56 : W, cols = !wide && n > 2 ? 2 : n, rows = Math.ceil(n / cols), y0 = H * (wide ? .22 : .17), ht = H - foot - y0 - H * .03;
    const w = Math.min(wd / cols * .84, ht / rows * .90 / 1.3, 230), r = Math.floor(i / cols);
    const row = Math.min(cols, n - r * cols);
    return { x: x0 + wd / 2 + (i % cols - (row - 1) / 2) * wd / cols, y: y0 + ht * (r + .5) / rows, w };
  }
  const slot = i => { const { W, H, wide, foot } = geo; return wide ? { x: W * .085, y: H * (.36 + i * .245), w: Math.min(H * .17, W * .11) } : { x: W * (.115 + i * .19), y: H - foot * .47, w: Math.min(W * .17, foot * .72 / 1.3 * 1.1) }; };
  const middle = () => ({ x: geo.x + geo.w / 2, y: geo.y + geo.w * .65, w: geo.w });
  function put(el, p){
    el.at = p; el.style.width = p.w + "px"; el.style.height = p.w * 1.3 + "px";
    el.style.left = p.x - p.w / 2 + "px"; el.style.top = p.y - p.w * .65 + "px";
  }
  function hop(el, to, ms = HOP){
    const from = el.at; put(el, to);
    if(app.reduced || !from) return;
    const dx = from.x - to.x, dy = from.y - to.y, k = from.w / to.w, up = Math.max(50, Math.abs(dy) * .3);
    el.animate([0, .2, .4, .6, .8, 1].map(t => ({ transform: `translate(${dx * (1 - t)}px,${dy * (1 - t) - Math.sin(t * Math.PI) * up}px) scale(${k + (1 - k) * t})` })), { duration: ms, easing: "linear" });
  }
  function build(){
    man.style.cssText = `left:${geo.man.x - geo.man.s * .36}px;top:${geo.man.y - geo.man.s}px;width:${geo.man.s * .72}px;height:${geo.man.s}px`;
  }

  /* ---------- 1. she asks, he finds it ---------- */
  function clear(){
    clearTimeout(askT); clearTimeout(idleT); ask.show(null); q.stop(); voice && voice.stop(); voice = null;
    for(const e of [...world.children]) if(!e.classList.contains("real3d") && e !== paint) e.remove();
    picks = []; out = []; plot = null; job = null; live = false; target = null; fingers.clear(); wipe();
  }
  function begin(){
    clear(); lay(); phase = "find"; last = null;
    man = make("button", "snowman"); man.setAttribute("aria-label", "The snowman"); man.dataset.n = 0; build(); man.style.pointerEvents = "none";
    touch(man, () => { jiggle(man, app.reduced); S.flump(); V.reactIfQuiet("tickle"); });
    Object.assign(truck, geo.park, { up: 0, blade: 1, trip: null, wag: 0 });
    choose(); soon(500);
  }
  function choose(){
    const s = app.state, used = out.map(b => L.big(b.ch)), left = s.set.filter(c => !used.includes(L.big(c))), pool = left.length ? left : s.set;
    const next = L.question(s, last, pool); target = next.ch; sound = next.sound;
    const group = L.shuffle(next.group);
    picks = group.map((c, i) => {
      const b = make("button", "cand pick", friend(c, HUES[(hues++ * 5 + 1) % HUES.length], suitFor(c))); b.hue = HUES[((hues - 1) * 5 + 1) % HUES.length];
      b.ch = c; b.setAttribute("aria-label", "Letter " + c); b.style.animationDelay = i * 90 + "ms";
      put(b, seat(i, group.length)); touch(b, () => tap(b)); return b;
    });
    live = false; q.stop(); unanswered = 0;
  }
  const soon = ms => { clearTimeout(askT); askT = later(question, ms); };
  async function question(){
    if(document.hidden || phase !== "find") return;
    if(V.talking()){ V.keep(); return soon(300); }
    const me = life, now = target, still = () => here(me) && live && now === target, card = () => { if(still()){ ask.show(q.face(), !q.shown()); if(q.helped) hint(); } };
    if(live && unanswered > 1) q.helped = true;
    if(!live){ live = true; q.start(target, sound, true, picks.length); }
    const owed = q.held(c => picks.some(b => b.ch === c));
    if(owed){ jiggle(picks.find(b => b.ch === owed).firstChild, app.reduced); await V.say(V.letterClip(owed)); await V.wait(300); if(!still()) return; if(V.talking()) return soon(300); }
    ask.show(q.face(), !q.heard || !q.shown());
    const ok = await V.question(target, sound, q.asking(still), card);
    if(!still()) return;
    if(!ok) return soon(1200);
    if(q.owes()) return soon(600);      /* he touched one while she was talking: whose name was that? */
    if(++unanswered < 3) soon(8000);
  }
  function hint(){
    q.helped = true;
    const b = picks.find(x => x.ch === target); if(!b) return;
    b.classList.add("hint"); jiggle(b.firstChild, app.reduced); setTimeout(() => b.classList.remove("hint"), 1300);
  }
  function tap(b){
    if(phase !== "find" || !picks.includes(b)) return say(b);
    if(unanswered >= 3) soon(700);
    unanswered = 0;
    const how = live ? q.tap(b.ch) : "idle";
    if(how === "right") return found(b);
    if(how === "told"){ jiggle(b.firstChild, app.reduced); V.say(V.letterClip(b.ch)); soon(1200); return; }
    if(how !== "wrong") return say(b);
    jiggle(b.firstChild, app.reduced); S.bonk(); V.say(...V.called(b.ch, sound));
    soon(1200);
  }
  const say = b => { jiggle(b.querySelector(".friend"), app.reduced); if(!live && !V.label(b.ch)){ S.drop(); if(picks.includes(b)) q.hold(b.ch); } };

  /* ---------- 2. flump ---------- */
  async function found(b){
    const me = life; phase = "fall"; live = false; clearTimeout(askT);
    app.state.round++; last = target; app.save(); ask.show(null); S.sparkle(); joke = funny(q.how);
    for(const x of picks) if(x !== b){ x.classList.add("away"); setTimeout(() => x.remove(), 420); }
    picks = []; b.classList.remove("pick", "hint"); b.style.animationDelay = ""; b.classList.add("plot"); plot = b;
    hop(b, middle());
    const told = V.found(b.ch, L.tellSound(app.state), V.cheer(app.state.praise, q.how, q.need()), null, () => jiggle(b.firstChild, app.reduced));
    await Promise.all([told, V.wait(app.reduced ? 500 : HOP + 500)]);
    if(!here(me)) return;
    wipe();
    const box = L.card(app.state.hist, b.ch).box;
    job = { ch: b.ch, hue: b.hue, lines: road(b.ch), i: 0, s: 0, want: 0, cover: 0, melt: 0, help: guide(box), show: 0, spray: 0, el: b };
    /* down it comes */
    S.whoosh(); b.classList.add("falling"); b.firstChild.classList.add("asleep");
    await V.wait(app.reduced ? 0 : FALL * .55); if(!here(me)) return;
    S.flump(); b.classList.add("under");
    await V.wait(app.reduced ? 100 : FALL * .45); if(!here(me)) return;
    job.cover = 1;
    drive();
  }

  /* ---------- 3. he digs it out ---------- */
  const spot = ([x, y]) => [geo.x + x * geo.k, geo.y + y * geo.k];
  function pose(i, s){ const l = job.lines[i], [x, y] = spot(l.where(s)); return { x, y, a: l.way(s) }; }
  function trip(to, ms, then){ truck.trip = { from: { x: truck.x, y: truck.y, a: truck.a }, to, t: 0, ms: app.reduced ? 1 : ms, then }; }
  function drive(){
    const me = life; phase = "come"; S.beep();
    trip(pose(0, 0), 900, () => { if(!here(me) || !job) return; phase = "plow"; shows = 0; S.drop(); wait_(2600); });
    voice = V.dragVoice(V.letterClip(job.ch), 620, 2200);
    if(fingers.size && !V.talking()) V.label(job.ch);
  }
  /* what he does with his finger, in the letter's own numbers */
  function follow(cx, cy, tapped){
    if(!job || phase !== "plow" && phase !== "next") return;
    clearTimeout(idleT); shows = 0; job.show = 0;
    if(phase !== "plow") return;
    const r = world.getBoundingClientRect(), x = (cx - r.left - world.clientLeft - geo.x) / geo.k, y = (cy - r.top - world.clientTop - geo.y) / geo.k, l = job.lines[job.i];
    if(job.want - job.s > AHEAD * 1.6) return;                    /* it is on its way: his finger went faster than a plow can */
    const to = pull(l, job.want, x, y);
    if(to > job.want) job.want = to; else if(tapped) job.want = Math.min(l.long, job.want + TAP); else truck.wag = 1;
  }
  /* if he waits: the arrows come, the plow hoots and rolls on a little by itself. A few times, and then it is quiet */
  function wait_(ms){
    clearTimeout(idleT); if(phase !== "plow" || shows > 3) return;
    idleT = later(() => {
      if(phase !== "plow" || fingers.size) return;
      shows++; job.show = 1; S.beep(); if(!V.talking()) V.label(job.ch);
      job.want = Math.min(job.lines[job.i].long, Math.max(job.want, job.s) + TAP * 1.3); wait_(6500);
    }, ms);
  }
  function wipe(){ mg.globalCompositeOperation = "source-over"; mg.fillStyle = "#000"; mg.fillRect(0, 0, mask.width, mask.height); wiped++; }
  /* red: what the blade has cleared. Green, wider and soft: where the snow it pushed aside lies */
  function scrape(a, b){
    mg.globalCompositeOperation = "lighten"; mg.lineCap = "round"; mg.setTransform(DOTS, 0, 0, DOTS, 0, 0);
    for(const [w, c] of [[BLADE + 22, "rgba(0,90,0,1)"], [BLADE + 14, "rgba(0,170,0,1)"], [BLADE + 6, "rgba(0,255,0,1)"], [BLADE + 1.6, "rgba(120,255,0,1)"], [BLADE, "rgba(255,255,0,1)"]]){ mg.strokeStyle = c; mg.lineWidth = w; mg.beginPath(); mg.moveTo(...a); mg.lineTo(b[0] + .01, b[1]); mg.stroke(); }
    mg.setTransform(1, 0, 0, 1, 0, 0); wiped++;
  }
  function lineDone(){
    const me = life; job.i++;
    if(job.i < job.lines.length){
      phase = "next"; S.drop(); const to = pose(job.i, 0), far = Math.hypot(to.x - truck.x, to.y - truck.y) / geo.w;
      job.s = job.want = 0;
      return trip(to, 330 + far * 420, () => { if(here(me) && job){ phase = "plow"; if(!fingers.size) wait_(2600); } });
    }
    up();
  }

  /* ---------- 4. up it pops ---------- */
  async function up(){
    const me = life, b = job.el, ch = job.ch; phase = "up"; clearTimeout(idleT); voice && voice.stop(); voice = null;
    job.melt = 1; trip(geo.park, 820); S.sparkle();
    await V.wait(app.reduced ? 50 : 300); if(!here(me)) return;
    /* not under the plow: it came up with the blade across its eyes */
    const on = () => { const x = (truck.x - geo.x) / geo.k, y = (truck.y - geo.y) / geo.k; return x > -12 && x < 112 && y > 10 && y < 146; };
    for(let i = 0; i < 20 && truck.trip && on(); i++){ await V.wait(40); if(!here(me)) return; }
    b.classList.remove("under", "falling"); b.classList.add("free"); b.firstChild.classList.remove("asleep"); S.pop(1.4); jiggle(b.firstChild, app.reduced); job.cover = 0;
    wipe();              /* the road has become the letter. It used to stay behind, and the next three walked in on top of it */
    /* it was saying its name as he drove: it gets to the end of that first */
    const heard = V.done().then(() => here(me) && tell(b.firstChild, ch, { word: app.state.sayWord, here: () => here(me) }));
    await Promise.all([heard, V.wait(2200)]); if(!here(me)) return;
    if(out.length === 1) await sayIt(b, ch, () => here(me)); if(!here(me)) return;      /* once in a round */
    await play(b.firstChild, joke, app.reduced); if(!here(me)) return;
    /* and home with it, while the snowman gets another ball */
    const n = out.push(b); plot = null; job = null; b.classList.remove("plot", "free"); b.classList.add("home"); hop(b, slot(n - 1)); S.hop();
    await V.wait(app.reduced ? 0 : HOP * .7); if(!here(me)) return;
    man.dataset.n = n; man.at = performance.now(); man.classList.remove("born"); void man.offsetWidth; man.classList.add("born"); man.style.pointerEvents = ""; S.flump();
    if(n >= MANY) return finale();
    phase = "find"; choose(); soon(700);
  }
  async function finale(){
    const me = life; phase = "end"; await V.wait(500); if(!here(me)) return; S.sparkle();
    for(const t of [0, 640, 1280]) later(() => { out.forEach((b, i) => later(() => jiggle(b.firstChild, app.reduced), i * 110)); later(() => jiggle(man, app.reduced), 330); }, t);
    await V.wait(2900); if(here(me)) app.roundOver("plow");
  }

  /* ---------- every moment ---------- */
  const turn = (a, b, t) => { let d = (b - a) % 6.2832; if(d > 3.1416) d -= 6.2832; if(d < -3.1416) d += 6.2832; return a + d * t; };
  function step(ts){
    raf = requestAnimationFrame(step); const dt = Math.min(.05, was ? (ts - was) / 1000 : 0); was = ts; if(!geo) return;
    truck.wag = Math.max(0, truck.wag - dt * 3);
    const j = truck.trip;
    if(j){
      j.t = Math.min(1, j.t + dt * 1000 / j.ms); const e = j.t * j.t * (3 - 2 * j.t);
      truck.x = j.from.x + (j.to.x - j.from.x) * e; truck.y = j.from.y + (j.to.y - j.from.y) * e; truck.a = turn(j.from.a, j.to.a, e); truck.up = Math.sin(j.t * Math.PI); truck.blade = 1; truck.run += dt * 60;
      if(j.t >= 1){ truck.trip = null; truck.up = 0; j.then && j.then(); }
    } else if(job && phase === "plow"){
      const l = job.lines[job.i], to = Math.min(l.long, job.want); truck.blade = Math.max(0, truck.blade - dt * 6);
      if(to > job.s + .01){
        const from = job.s; job.s = Math.min(to, job.s + SPEED * dt * (1 + (to - from) / 40));
        if(from === 0) scrape(l.where(0), l.where(0));
        for(let a = from; a < job.s;){ const b = Math.min(job.s, a + 3); scrape(l.where(a), l.where(b)); a = b; }
        job.spray += job.s - from; truck.run += job.s - from;
        if(job.spray > 7){ job.spray = 0; S.crunch(); job.puff = (job.puff | 0) + 1; }
      }
      const p = pose(job.i, job.s); truck.x = p.x; truck.y = p.y; truck.a = turn(truck.a, p.a, Math.min(1, dt * 14));
      if(job.s >= l.long - .05) lineDone();
    }
    if(!world.classList.contains("real")) draw();
  }

  /* ---------- the same in flat colours, for a device that can't do it solid ---------- */
  const paint = document.createElement("canvas"); paint.className = "paint"; world.appendChild(paint);
  const veil = document.createElement("canvas"), vg = veil.getContext("2d");
  function draw(){
    const { W, H, k } = geo, dpr = Math.min(2, window.devicePixelRatio || 1), g = paint.getContext("2d");
    if(paint.width !== Math.round(W * dpr) || paint.height !== Math.round(H * dpr)){ paint.width = Math.round(W * dpr); paint.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if(job && (job.cover || plot && plot.classList.contains("under")) && !job.melt){
      const w = Math.round(GLYPH.w * k * dpr), h = Math.round(GLYPH.h * k * dpr); if(veil.width !== w || veil.height !== h){ veil.width = w; veil.height = h; }
      vg.setTransform(1, 0, 0, 1, 0, 0); vg.globalCompositeOperation = "source-over"; vg.clearRect(0, 0, w, h); vg.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
      const line = (c, wide, dy) => { vg.font = '800 100px "Baloo 2"'; vg.textAlign = "center"; vg.lineJoin = "round"; vg.strokeStyle = vg.fillStyle = c; vg.lineWidth = wide; vg.strokeText(job.ch, GLYPH.x, lineOf(job.ch) + dy); vg.fillText(job.ch, GLYPH.x, lineOf(job.ch) + dy); };
      line("#eef5fb", 16, 0); line(["#dbe7f2", "#d0dfee", "#c2d5e8"][job.help], 1, 0);
      vg.globalCompositeOperation = "destination-out"; vg.lineCap = vg.lineJoin = "round"; vg.lineWidth = BLADE + 7;
      job.lines.forEach((l, i) => { const to = i < job.i ? l.long : i === job.i ? job.s : 0; if(!to) return; vg.beginPath(); for(let s = 0; ; s = Math.min(to, s + 3)){ vg[s ? "lineTo" : "moveTo"](...l.where(s)); if(s >= to) break; } vg.stroke(); });
      g.drawImage(veil, geo.x, geo.y, GLYPH.w * k, GLYPH.h * k);
      for(const [x, y, a, f] of arrows()){ g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = f; g.strokeStyle = "#f08a24"; g.lineWidth = 3.4 * k; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-2.4 * k, -4.4 * k); g.lineTo(2.4 * k, 0); g.lineTo(-2.4 * k, 4.4 * k); g.stroke(); g.restore(); }
    }
    const s = 30 * k * (1 + truck.up * .10), box = (c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x * s, y * s, w * s, h * s, r * s); g.fill(); };
    g.save(); g.translate(truck.x, truck.y); g.rotate(truck.a); g.translate(-.62 * s, 0); g.fillStyle = "rgba(60,90,130,.22)"; g.beginPath(); g.roundRect(-.52 * s, -.22 * s + truck.up * 8, 1.1 * s, .62 * s, .1 * s); g.fill();
    for(const x of [-.36, .22]) for(const y of [-.34, .22]) box("#33302e", x, y, .24, .12, .04);
    box("#f4f1ea", -.50, -.27, .56, .54, .06); box("#c9b48a", -.44, -.20, .44, .40, .10); box(COATS[world.dataset.truck | 0][0], .06, -.27, .42, .54, .10); box("#9fd3ea", .30, -.21, .10, .42, .04); box("#ffc21f", .14, -.07, .12, .14, .06); box("#ffc93a", .54, -.42, .13, .84, .05); g.restore();
  }
  /* the arrows on the road ahead of him, walking the way it goes: x, y, which way, how clear */
  function arrows(){
    if(!job || phase !== "plow" || job.melt) return [];
    const l = job.lines[job.i], all = job.help === 2 || job.show, next = all ? 1e9 : job.help ? 40 : 0, o = [], t = app.reduced ? .5 : performance.now() / 700 % 1;
    for(let s = Math.ceil((job.s + 12) / 15) * 15 - 15 + t * 15; s < Math.min(l.long - 2, job.s + next); s += 15) if(s > job.s + 11){ const [x, y] = spot(l.where(s)); o.push([x, y, l.way(s), Math.min(1, (s - job.s - 11) / 6, (l.long - s) / 6)]); }
    return o;
  }

  /* ---------- his finger ---------- */
  world.addEventListener("pointerdown", e => {
    e.preventDefault(); if(!geo) return; fingers.add(e.pointerId); try { world.setPointerCapture(e.pointerId); } catch {}
    if(phase === "plow" || phase === "next"){ if(voice && fingers.size === 1) voice.start(e.clientX, e.clientY); follow(e.clientX, e.clientY, true); return; }
    const r = world.getBoundingClientRect(); poof(e.clientX - r.left - world.clientLeft, e.clientY - r.top - world.clientTop);
    if(!live && phase !== "fall" && phase !== "up") V.reactIfQuiet("tickle");
  });
  world.addEventListener("pointermove", e => { if(!fingers.has(e.pointerId)) return; if(voice) voice.move(e.clientX, e.clientY); follow(e.clientX, e.clientY, false); });
  const lift = e => { if(!fingers.delete(e.pointerId) || fingers.size) return; voice && voice.stop(); if(phase === "plow") wait_(4200); };
  world.addEventListener("pointerup", lift); world.addEventListener("pointercancel", lift);
  /* patting the snow */
  function poof(x, y){
    S.crunch(); if(app.reduced) return;
    const p = make("i", "poof"); p.style.cssText = `left:${x}px;top:${y}px`; setTimeout(() => p.remove(), 700);
  }
  app.$("#plowAgain").addEventListener("click", () => {
    if(phase === "find"){ if(picks.length){ V.hush(); unanswered = 0; question(); } }
    else if(job && !V.talking()) V.say(...V.called(job.ch, sound));
  });

  let rt = 0;
  window.addEventListener("resize", () => {
    if(app.current !== "plow") return;
    clearTimeout(rt); rt = setTimeout(() => { if(app.current === "plow" && seen !== world.clientWidth + "x" + world.clientHeight) move(); }, 220);
  });
  function move(){
    lay(); build(); picks.forEach((b, i) => put(b, seat(i, picks.length))); out.forEach((b, i) => put(b, slot(i))); if(plot) put(plot, middle());
    if(truck.trip) truck.trip.to = phase === "come" ? pose(0, 0) : phase === "next" ? pose(job.i, 0) : geo.park; else if(phase !== "plow") Object.assign(truck, geo.park);
  }

  const solid = snowfield(world, { get geo(){ return geo; }, get job(){ return job; }, get plot(){ return plot; }, get phase(){ return phase; }, truck, arrows, FALL,
    /* what he has cleared, for the snow to be drawn with */
    done(){ if(sent !== wiped){ sent = wiped; skin = stageNow().clearedFrom(mask); } return skin; } });
  let down = () => {}, sent = -1, skin = null;
  const run = on => { cancelAnimationFrame(raf); was = 0; if(on) raf = requestAnimationFrame(step); };

  return {
    enter(){ life++; app.show("plow"); app.wear("plow", world); begin(); run(true); sent = -1; down(); down = real(app, "plow", world, solid); },
    freeze(){ V.hush(); clearTimeout(askT); clearTimeout(idleT); fingers.clear(); voice && voice.stop(); },
    thaw(){ if(phase === "find"){ unanswered = 0; soon(1200); } else if(phase === "plow"){ shows = 0; wait_(2600); } },
    leave(){ down(); run(false); life++; phase = ""; truck.trip = null; clear(); }
  };
}
