/* The birthday party: he bakes a cake, finds the candles, blows them out, and
 * gives everyone a slice.
 *
 * The candles are his letters, five of them, and each letter turns up three times
 * for a reason he would care about even if it were not a letter:
 *   - to find it: she asks for one by its name or its sound, and it is his answer that
 *     puts it on the cake and lights it. The same questions as the bubbles, from learn.js;
 *   - to blow it out: it says its name and its sound as the flame goes;
 *   - to feed it: a slice of cake, and it tells him its name, its sound and its word.
 * In between is nothing but play. The cake is any flavours he likes, sprinkles fall
 * wherever he pats it, and balloons are there to be popped. None of that can go wrong.
 *
 * A wrong candle says its own name and stays where it is. Nothing is taken away.
 */
import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as L from "./learn.js";
import { makeAsk } from "./ask.js";
import { friend, jiggle, picture, suitFor, wordFor, HUES, listening } from "./art.js";
import { tellWhile } from "./tell.js";
import { real } from "./stage.js";
import { birthday } from "./cake.js";
import { funny, play } from "./silly.js";

const CANDLES = 5, LAYERS = 3;
const PLACE = [2, 1, 3, 0, 4];                       /* the first one goes in the middle */
const FLAVOURS = ["berry", "cocoa", "lemon", "blue"];
const SPRINKLES = 70;
const HOP = 620;                                     /* how long a letter is in the air */

export function makeParty(app){
  const world = app.$("#party"), ask = listening(app.$("#partyAsk"));
  let life = 0, phase = "", cakes = 0, hues = 0;
  let cake = null, geo = null, seen = "";
  let poured = 0, on = [], picks = [], fed = 0, eating = null;
  let target = null, last = null, sound = false, live = false, telling = false, unanswered = 0;      /* telling: he has just found one */
  const q = makeAsk(app, V.mayStop), tells = V.makeLine();        /* what counts as an answer: ask.js */
  let askT = 0, idleT = 0, blowT = 0, again = null;        /* again: the hint he was being given, for when he comes back */

  const here = me => me === life;
  const later = (f, ms) => { const me = life; return setTimeout(() => { if(here(me)) f(); }, ms); };
  const make = (tag, cls, html = "") => { const e = document.createElement(tag); if(tag === "button") e.type = "button"; e.className = cls; e.innerHTML = html; world.appendChild(e); return e; };
  const touch = (el, f) => el.addEventListener("pointerdown", e => { e.preventDefault(); if(f(e) !== false) e.stopPropagation(); });

  /* ---------- where everything goes ----------
   * The cake over the table, or beside it when the screen lies on its side. */
  function lay(){
    const W = world.clientWidth, H = world.clientHeight, wide = W > H * 1.15; seen = W + "x" + H;
    const w = wide ? Math.min(W * .46, H * .94, 620) : Math.min(W * .88, H * .52, 620);
    geo = { W, H, wide, w, lh: w * .125, x: wide ? Math.max(W * .27, w * .56) : W / 2, base: H * (wide ? .80 : .545), stand: w * .10 };
    geo.top = geo.base - geo.lh * LAYERS;
  }
  /* i of n along the table: in one row, or in two if that lets them be bigger */
  function seat(i, n, grow = 1, single = false){
    const { W, H, wide, w, x, base, stand } = geo, x0 = wide ? x + w * .56 : 0, y0 = wide ? H * .20 : base + stand, wd = W - x0, ht = H - y0;
    const half = Math.ceil(n / 2), most = Math.max(150, Math.min(W, H) * .22), one = Math.min(wd / n * .84, ht * .62 / 1.3, most), two = Math.min(wd / half * .80, (wide ? H * .205 : ht * .38) / 1.3, most);
    if(single || n < 4 || two < one * 1.12) return { x: x0 + wd * (i + .5) / n, y: y0 + ht * (wide ? .56 : .55), w: one * grow };
    const front = i >= half, many = front ? n - half : half, j = front ? i - half : i;
    return { x: x0 + wd / 2 + (j - (many - 1) / 2) * wd / half, y: wide ? H * (front ? .845 : .57) : y0 + ht * (front ? .76 : .30), w: two * grow, front, side: front && many > 1 ? Math.sign(j - (many - 1) / 2) : 0 };
  }
  /* nearer to him when the screen is on its side, so that he looks down into them */
  const bowlAt = i => { const p = seat(i, FLAVOURS.length, 1, geo.wide); return geo.wide ? { ...p, y: geo.H * .80 } : p; };
  const slot = i => ({ x: geo.x + (i - 2) * geo.w * .178, y: geo.top - geo.w * .176 * .62, w: geo.w * .176 });
  function put(el, p, tall = 1.3){
    el.at = p; el.style.width = p.w + "px"; el.style.height = p.w * tall + "px";
    el.style.left = p.x - p.w / 2 + "px"; el.style.top = p.y - p.w * tall / 2 + "px";
  }
  /* it jumps from where it was to where it is going */
  function hop(el, to, ms = HOP){
    const from = el.at; put(el, to);
    if(app.reduced || !from) return;
    const dx = from.x - to.x, dy = from.y - to.y, k = from.w / to.w, up = Math.max(60, Math.abs(dy) * .35);
    el.animate([0, .2, .4, .6, .8, 1].map(t => ({ transform: `translate(${dx * (1 - t)}px,${dy * (1 - t) - Math.sin(t * Math.PI) * up}px) scale(${k + (1 - k) * t})` })), { duration: ms, easing: "linear" });
    setTimeout(() => jiggle(el.querySelector(".friend"), app.reduced), ms - 40);
  }

  /* ---------- 1. the cake ---------- */
  function clear(){
    clearTimeout(askT); rest(); clearTimeout(blowT); ask.show(null); q.stop(); tells.clear();
    for(const e of [...world.children]) if(!e.classList.contains("real3d")) e.remove();
    poured = 0; on = []; picks = []; fed = 0; eating = null; live = telling = false; target = last = null;
  }
  function bake(){
    clear(); lay(); phase = "bake"; world.classList.remove("dusk"); cakes++;
    make("i", "bunting"); make("i", "table");
    cake = make("button", "cake", '<i class="stand"></i>'); cake.setAttribute("aria-label", "The cake"); dress();
    touch(cake, e => pat(e));
    FLAVOURS.forEach((f, i) => {
      const b = make("button", "bowl", "<i></i>"); b.dataset.f = f; b.setAttribute("aria-label", "A bowl of cake mix");
      put(b, bowlAt(i), .8); touch(b, () => pour(b));
    });
    for(const [x, y] of geo.wide ? [[.06, .24], [.57, .16], [.80, .14], [.94, .20]] : [[.10, .15], [.30, .09], [.71, .09], [.90, .15]]) balloon(x, y);
    V.say(cakes === 1 ? V.has("party-cake") || "prompt-letsplay" : "react-again");
    idle(() => { for(const b of world.querySelectorAll(".bowl")) jiggle(b, app.reduced); }, 4200);
  }
  function dress(){
    const g = geo; cake.style.cssText = `left:${g.x - g.w / 2}px;top:${g.top}px;width:${g.w}px;height:${g.lh * LAYERS}px;--lh:${g.lh}px;--stand:${g.stand}px;--eaten:${fed}`;      /* turned round half way through the cake, it is still half eaten */
    world.style.setProperty("--table", g.base + g.stand * .55 + "px");
  }
  /* something to do if he has stopped, a few times and then quietly */
  function idle(f, ms, n = 3){ rest(); again = () => idle(f, ms); if(n) idleT = later(() => { f(); idle(f, ms * 1.4, n - 1); }, ms); }
  const rest = () => { clearTimeout(idleT); again = null; };

  function pour(b){
    jiggle(b, app.reduced);
    if(phase !== "bake" || poured >= LAYERS){ V.reactIfQuiet("tickle"); return; }
    const n = poured++, f = b.dataset.f; S.drop(); rest();
    const land = () => {
      const l = document.createElement("i"); l.className = "layer"; l.dataset.f = f; l.style.setProperty("--n", n); cake.appendChild(l);
      if(!app.reduced) l.animate([{ transform: "translateY(-46%) scale(.86,1.3)" }, { transform: "scale(1.09,.70)", offset: .38 }, { transform: "scale(.97,1.10)", offset: .68 }, { transform: "none" }], { duration: 430, easing: "ease-out" });
      S.plop(n); V.reactIfQuiet(n < LAYERS - 1 ? "pour" : "poured");
      if(n === LAYERS - 1) later(ice, 900);
      else idle(() => { for(const x of world.querySelectorAll(".bowl")) jiggle(x, app.reduced); }, 4200);
    };
    if(app.reduced) return land();
    const g = geo, s = g.w * .30, blob = make("i", "blob"), y1 = g.base - g.lh * n - s * .4, x0 = b.at.x, y0 = b.at.y - b.at.w * .3; blob.dataset.f = f; blob.dataset.n = n; blob.born = performance.now(); blob.ms = 520;
    blob.style.cssText = `width:${s}px;height:${s}px;left:${-s / 2}px;top:${-s / 2}px`;
    const lift = Math.max(70, (y0 - g.top) * .9);
    blob.animate([0, .15, .3, .45, .6, .75, .9, 1].map(t => ({ transform: `translate(${x0 + (g.x - x0) * t}px,${y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * lift}px) scale(${.45 + .55 * t})` })), { duration: 520, easing: "linear" })
      .finished.then(() => blob.remove(), () => {});
    later(land, 500);
  }
  function ice(){
    cake.classList.add("iced"); S.sparkle(); jiggle(cake, app.reduced);
    world.querySelectorAll(".bowl").forEach((b, i) => { b.classList.add("away"); setTimeout(() => b.remove(), 420); });
    later(candles, 1000);
  }

  /* patting the cake: sprinkles, wherever his finger is */
  function pat(e){
    if(phase === "blow") return false;
    const tall = cake.classList.contains("iced") ? LAYERS : cake.querySelectorAll(".layer").length;
    if(!tall){ S.bonk(); return; }
    const g = geo, r = world.getBoundingClientRect(), x = e.isTrusted ? e.clientX - r.left - world.clientLeft : g.x, y = e.isTrusted ? e.clientY - r.top - world.clientTop : g.top;
    S.shake();
    for(let i = 0; i < 7; i++){
      const s = document.createElement("i"), px = Math.max(-.46, Math.min(.46, (x - g.x) / g.w + (Math.random() - .5) * .22)), top = g.base - g.lh * tall;
      const py = Math.max(top + 3, Math.min(g.base - 5, y + (Math.random() - .5) * g.lh * 1.3));
      s.className = "sprinkle"; s.dataset.x = px; s.dataset.y = py; s.dataset.c = i % 5; s.dataset.a = Math.random() * 3.14;
      s.style.cssText = `left:${(px + .5) * 100}%;top:${py - g.top}px;rotate:${s.dataset.a}rad`; cake.appendChild(s);
      if(!app.reduced) s.animate([{ transform: "translateY(-60px)", opacity: 0 }, { opacity: 1, offset: .3 }, { transform: "none" }], { duration: 260 + i * 40, easing: "ease-in" });
    }
    const all = cake.querySelectorAll(".sprinkle"); for(let i = 0; i < all.length - SPRINKLES; i++) all[i].remove();
    if(phase !== "candles") V.reactIfQuiet("poured");
  }

  /* ---------- 2. the candles: she asks, he finds ---------- */
  async function candles(){
    phase = "candles"; const me = life;
    choose();
    const first = V.has("party-candles"); if(first) await V.next(() => here(me), first);
    if(here(me)) soon(300);
  }
  function choose(){
    const s = app.state, used = on.map(b => L.big(b.ch)), left = s.set.filter(c => !used.includes(L.big(c))), pool = left.length ? left : s.set;
    const next = L.question(s, last, pool); target = next.ch; sound = next.sound;
    for(const b of picks){ b.classList.add("away"); setTimeout(() => b.remove(), 420); }
    const group = L.shuffle(next.group);
    picks = group.map((c, i) => {
      const b = make("button", "cand pick", '<i class="stick"></i>' + friend(c, HUES[(hues++ * 5 + 1) % HUES.length], suitFor(c)) + '<i class="flame"></i>');
      b.ch = c; b.setAttribute("aria-label", "Letter " + c); b.style.animationDelay = i * 90 + "ms";
      put(b, seat(i, group.length)); touch(b, e => tap(b, e)); return b;
    });
    live = false; q.stop(); unanswered = 0;
  }
  const soon = ms => { clearTimeout(askT); askT = later(question, ms); };
  /* just as the bubbles do it: she waits until she has finished whatever she was
     saying, asks again if he drifts off, and after three goes leaves him be */
  async function question(){
    if(document.hidden || phase !== "candles") return;
    if(V.talking()){ V.keep(); return soon(300); }
    const me = life, was = target, still = () => here(me) && live && was === target, card = () => { if(still()){ ask.show(q.face(), !q.shown()); if(q.helped) hint(); } };
    if(live && unanswered > 1) q.helped = true;
    if(!live){ live = true; q.start(target, sound, true, picks.length); }
    const owed = q.held(c => picks.some(b => b.ch === c));
    if(owed){ jiggle(picks.find(b => b.ch === owed).querySelector(".friend"), app.reduced); await V.say(V.letterClip(owed)); await V.wait(300); if(!still()) return; if(V.talking()) return soon(300); }
    ask.show(q.face(), !q.heard || !q.shown());            /* the ear, until she says it */
    const ok = await V.question(target, sound, q.asking(still), card);
    if(!still()) return;
    if(!ok) return soon(1200);
    if(q.owes()) return soon(600);      /* he touched one while she was talking: whose name was that? */
    if(++unanswered < 3) soon(8000);
  }
  function hint(){
    q.helped = true;                     /* found after this, it is help and not knowing */
    const b = picks.find(x => x.ch === target); if(!b) return;
    b.classList.add("hint"); jiggle(b.querySelector(".friend"), app.reduced); setTimeout(() => b.classList.remove("hint"), 1300);
  }

  function tap(b, e){
    /* a key or a switch has no finger to swipe with, so it blows out the one it is on */
    if(phase === "blow" && !e.isTrusted){ if(b.classList.contains("lit")) out(b); return; }
    if(b.classList.contains("on")) return phase === "slice" ? serve(b) : phase === "blow" ? false : say(b);
    if(phase === "slice") return serve(b);
    if(phase !== "candles" || !picks.includes(b)) return say(b);
    if(unanswered >= 3) soon(700);
    unanswered = 0;
    const how = live ? q.tap(b.ch) : "idle";
    if(how === "right") return found(b);
    if(how === "told"){ jiggle(b.querySelector(".friend"), app.reduced); V.say(V.letterClip(b.ch)); soon(1200); return; }      /* she had only got to "Where is the..." */
    if(how !== "wrong") return say(b);                   /* before he has heard which one she wants: it is not an answer */
    jiggle(b.querySelector(".friend"), app.reduced);
    S.bonk(); V.say(...V.called(b.ch, sound));
    soon(1200);
  }
  const say = b => { jiggle(b.querySelector(".friend"), app.reduced); if(!live && !V.label(b.ch)){ S.drop(); if(picks.includes(b)) q.hold(b.ch); } };

  function found(b){
    live = false; telling = true; clearTimeout(askT);
    app.state.round++; last = target; app.save(); ask.show(null);
    S.sparkle();
    b.classList.remove("pick", "hint"); b.classList.add("on"); b.place = PLACE[on.length]; on.push(b); picks = picks.filter(x => x !== b);
    hop(b, slot(b.place));
    later(() => { b.classList.add("lit"); S.light(); }, app.reduced ? 0 : HOP + 60);
    const by = L.tellSound(app.state), me = life, f = b.querySelector(".friend");
    const told = V.found(b.ch, by, V.cheer(app.state.praise, q.how, q.need()), app.state.sayWord ? V.wordClip(wordFor(b.ch)) : null,
      () => jiggle(f, app.reduced),
      () => { if(suitFor(b.ch)){ f.classList.add("dressed"); later(() => f.classList.remove("dressed"), 1200); } else treat(b, 1200); });      /* gone again by the next question */
    /* The next ones hop up while she is still telling him about this one: an empty table
       for five seconds looks like a game that has stopped. She asks once she has finished. */
    V.wait(app.reduced ? 400 : HOP + 500).then(async () => {
      if(!here(me)) return;
      const more = on.length < CANDLES; if(more) choose();
      await told; if(!here(me)) return;
      telling = false; if(more) soon(300); else dusk();
    });
    for(const x of picks) x.classList.add("away");
  }

  /* ---------- 3. lights down, and he blows them out ---------- */
  async function dusk(){
    phase = "blow"; const me = life, row = [...on].sort((a, b) => a.place - b.place), going = () => here(me) && phase === "blow" && row.every(b => b.classList.contains("lit"));
    for(const b of picks) b.remove(); picks = [];
    world.classList.add("dusk");
    await V.wait(700); if(!going()) return;
    const song = V.has("party-song");
    if(song){                                        /* her singing, and the candles swaying to it */
      let i = 0; const beat = setInterval(() => { if(!going()) return clearInterval(beat); jiggle(row[i++ % row.length].querySelector(".friend"), app.reduced); }, 560);
      await V.say(song); clearInterval(beat);
    } else for(const b of row){                      /* until there is a song, they say who they are, one by one */
      if(!going()) return;
      jiggle(b.querySelector(".friend"), app.reduced); await V.next(going, V.letterClip(b.ch));
    }
    if(!going()) return;
    const nudge = () => { const b = on.find(x => x.classList.contains("lit")); if(b) jiggle(b.querySelector(".friend"), app.reduced); if(!V.talking()) V.say(V.has("party-blow") || "react-ready"); };
    nudge(); idle(nudge, 6000);
  }
  /* his finger is the wind: a tap, or one long swipe along the lot */
  function blow(x, y){
    for(const b of on) if(b.classList.contains("lit")){
      const { x: cx, y: cy, w } = b.at;
      if(Math.abs(x - cx) < w * .56 && y > cy - w * 1.6 && y < cy + w * .8) out(b);
    }
  }
  function out(b){
    if(V.talking() && on.every(x => x.classList.contains("lit"))) V.hush();           /* he couldn't wait for the end of the song */
    b.classList.remove("lit"); b.classList.add("out"); setTimeout(() => b.classList.remove("out"), 1700);
    const me = life; S.blow(); rest(); jiggle(b.querySelector(".friend"), app.reduced);
    clearTimeout(blowT); blowT = later(() => tells.only(() => here(me) && V.say(...V.called(b.ch, L.tellSound(app.state)))), 110);        /* one swipe takes several: the last one speaks, once whoever is speaking has finished */
    if(!on.some(x => x.classList.contains("lit"))) later(async () => { for(let i = 0; i < 60 && (V.talking() || tells.busy()); i++) await V.wait(70); if(phase === "blow") party(); }, 1100);
    else idle(() => { const b = on.find(x => x.classList.contains("lit")); if(b) jiggle(b.querySelector(".friend"), app.reduced); }, 4500);
  }

  /* ---------- 4. a slice for everyone ---------- */
  async function party(){
    phase = "hooray"; const me = life; world.classList.remove("dusk"); S.sparkle(); confetti();
    for(const b of on) jiggle(b.querySelector(".friend"), app.reduced);
    for(const [i, x] of (geo.wide ? [.17, .30, .45, .69] : [.50, .19, .81, .50]).entries()) later(() => balloon(x, geo.wide ? .10 + i % 2 * .10 : [.10, .23, .23, .25][i], true), i * 160);
    await V.wait(250); if(!here(me)) return;
    await Promise.all([V.next(() => here(me), V.has("party-happy") || V.cheer(app.state.praise, "hard"), V.named("call")), V.wait(1300)]);
    if(!here(me)) return;
    [...on].sort((a, b) => a.place - b.place).forEach((b, i) => later(() => { b.classList.remove("on"); b.classList.add("guest"); hop(b, seat(i, on.length, .92)); S.drop(); }, i * 130));
    await V.wait(app.reduced ? 200 : HOP + 600); if(!here(me)) return;
    phase = "slice"; tells.add(() => V.next(() => here(me), V.has("party-slice") || "react-more"));
    idle(() => { const b = on.find(x => !x.classList.contains("fed")); if(b) jiggle(b.querySelector(".friend"), app.reduced); }, 4500);
  }
  function serve(b){
    if(phase !== "slice") return;
    const f = b.querySelector(".friend"), first = !b.classList.contains("fed"), me = life; rest();
    if(first){
      b.classList.add("fed"); fed++; slice(b);
      L.touched(app.state.hist, b.ch); app.save();
    } else jiggle(f, app.reduced);
    if(tells.busy() && eating === b){ S.drop(); return; }               /* tapped twice, he is told once */
    /* He feeds them faster than she can say it: each is told in turn, only its name if there are more waiting */
    tells.add(async () => {
      if(!here(me) || phase !== "slice") return;
      eating = b; world.querySelectorAll(".treat").forEach(e => e.remove());
      jiggle(f, app.reduced);                        /* it is this one she is talking about */
      await tellWhile(tells.waiting, f, b.ch, { word: app.state.sayWord, here: () => here(me), onWord: () => { if(!suitFor(b.ch)) treat(b); } });
      if(!here(me) || phase !== "slice" || tells.waiting()) return;
      await play(f, funny(), app.reduced);              /* the hiccups, from all that cake */
      if(!here(me) || phase !== "slice" || tells.waiting()) return;
      if(fed < on.length) idle(() => { const x = on.find(x => !x.classList.contains("fed")); if(x) jiggle(x.querySelector(".friend"), app.reduced); }, 3000);
      else finale();
    }, b);
  }
  /* its picture, over its head */
  function treat(b, ms = 2600){
    const p = picture(wordFor(b.ch)); if(!p) return;
    const s = make("i", "treat", p), up = b.classList.contains("on"), w = b.at.w * (up ? 1.35 : 1);      /* a candle's goes on the front of the cake: over it are its flame and the bunting. Beside it when it is in the front row, so as not to stand in front of anyone */
    const x = b.at.x + (b.at.side || 0) * w * 1.02, y = up ? b.at.y + b.at.w * .82 : b.at.y - w * (b.at.side ? .5 : 1.62);
    s.style.cssText = `left:${Math.max(w * .5, Math.min(geo.W - w * .5, x)) - w * .5}px;top:${y}px;width:${w}px;height:${w}px;font-size:${w * .84}px`;
    later(() => s.remove(), ms);
  }
  function slice(b){
    cake.dataset.eaten = fed; cake.style.setProperty("--eaten", fed);
    if(app.reduced){ S.munch(); return; }
    /* It stands beside its letter, on the same bit of table: in front of its feet there is no room for it on a phone.
       On the side where there is room, and where nobody else's is */
    const g = geo, w = Math.min(g.w * .22, b.at.w * .52), s = make("i", "slice"), feet = b.at.y + b.at.w * .60, side = b.at.w * .33 + w * .55, busy = [...world.querySelectorAll(".slice")].filter(e => e !== s && e.at);
    const x1 = [1, -1].map(e => b.at.x + e * side).filter(x => x > w * .5 && x < g.W - w * .5).sort((p, q) => busy.some(e => Math.abs(e.at.x - p) < w && Math.abs(e.at.y - feet) < w) - busy.some(e => Math.abs(e.at.x - q) < w && Math.abs(e.at.y - feet) < w))[0] ?? b.at.x;
    const x0 = g.x, y0 = g.base - g.lh * 1.4, up = g.w * .30; s.at = { x: x1, y: feet }; s.born = performance.now(); s.ms = 560; s.dataset.i = fed - 1;
    s.dataset.f = cake.querySelector(".layer")?.dataset.f || "lemon"; s.style.cssText = `width:${w}px;height:${w * .8}px;left:${-w / 2}px;top:${-w * .8}px;transform-origin:50% 100%`;
    { const l = [...cake.querySelectorAll(".layer")].map(e => getComputedStyle(e).backgroundColor); s.style.setProperty("--cut", `linear-gradient(to top,${l.map((c, i) => `${c} ${i * 26}% ${i * 26 + 26}%`)})`); }      /* the cake he made, and not a plain brown one */
    const at = (t, k) => ({ transform: `translate(${x0 + (x1 - x0) * t}px,${y0 + (feet - y0) * t - Math.sin(t * Math.PI) * up}px) scale(${k})` });
    s.animate([0, .2, .4, .6, .8, 1].map(t => at(t, 1)), { duration: 560, easing: "linear", fill: "forwards" });
    [.70, .42, 0].forEach((k, i) => later(() => {
      if(!s.isConnected) return; S.munch(); jiggle(b.querySelector(".friend"), app.reduced);
      s.animate([at(1, [1, .70, .42][i]), at(1, k)], { duration: 130, fill: "forwards" });
      if(!k) setTimeout(() => s.remove(), 140);
    }, 640 + i * 330));
  }
  async function finale(){
    phase = "done"; const me = life; S.sparkle(); confetti();
    on.forEach((b, i) => { for(const t of [0, 620, 1240]) later(() => jiggle(b.querySelector(".friend"), app.reduced), t + i * 90); });
    await V.wait(2600); if(here(me)) app.roundOver("party");
  }

  /* ---------- balloons and paper ---------- */
  function balloon(x, y, rise){
    const w = Math.min(geo.W * .15, geo.H * .13, 92), b = make("button", "float", "<i></i>"); b.setAttribute("aria-label", "A balloon");
    b.dataset.c = world.querySelectorAll(".float").length % 5; b.style.zIndex = 1; put(b, { x: geo.W * x, y: geo.H * y + w * .3, w }, 1.24); b.style.animationDelay = -Math.random() * 4 + "s";
    if(rise && !app.reduced) b.firstChild.animate([{ transform: `translateY(${geo.H}px)` }, { transform: "none" }], { duration: 1700, easing: "cubic-bezier(.2,.6,.3,1)" });
    touch(b, () => {
      if(phase === "blow") return false;
      S.pop(1.1); const p = b.at; b.remove(); if(!live) V.reactIfQuiet("pop");
      if(!app.reduced) for(let i = 0; i < 7; i++){ const s = make("i", "scrap"), a = i / 7 * 6.283; s.dataset.c = b.dataset.c; s.style.cssText = `left:${p.x - 6}px;top:${p.y - 6}px;--dx:${Math.cos(a) * p.w * .9}px;--dy:${Math.sin(a) * p.w * .9}px`; setTimeout(() => s.remove(), 520); }
    });
  }
  function confetti(){
    if(app.reduced) return;
    const r = world.getBoundingClientRect();
    for(let i = 0; i < 30; i++){
      const p = document.createElement("div"), s = 7 + Math.random() * 11; p.className = "drop confetti";
      p.style.cssText = `position:fixed;width:${s}px;height:${s * .7}px;left:${r.left + Math.random() * r.width}px;top:${r.bottom - 10}px;animation-delay:${Math.random() * 300}ms;z-index:40`;
      document.body.appendChild(p); setTimeout(() => p.remove(), 1900);
    }
  }

  /* ---------- his finger ---------- */
  const fingers = new Set(), spot = e => { const r = world.getBoundingClientRect(); return [e.clientX - r.left - world.clientLeft, e.clientY - r.top - world.clientTop]; };
  world.addEventListener("pointerdown", e => { e.preventDefault(); fingers.add(e.pointerId); if(phase === "blow") blow(...spot(e)); else if(!live){ S.tick(3); if(phase !== "candles") V.reactIfQuiet("tickle"); } });
  world.addEventListener("pointermove", e => { if(phase === "blow" && fingers.has(e.pointerId)) blow(...spot(e)); });
  for(const n of ["pointerup", "pointercancel"]) window.addEventListener(n, e => fingers.delete(e.pointerId));
  app.$("#partyAgain").addEventListener("click", () => {
    if(phase === "candles"){ if(!telling && picks.length){ V.hush(); unanswered = 0; question(); } }       /* not while she is telling him about the one he has just found */
    else if(phase === "slice" && eating && !tells.busy() && !V.talking()) V.say(...V.teach(eating.ch, wordFor(eating.ch)));
    else if(!V.talking()) V.say({ bake: V.has("party-cake") || "prompt-letsplay", blow: V.has("party-blow"), slice: V.has("party-slice") }[phase]);      /* what there is to do now */
  });

  /* turned round: the same party, everything in its new place */
  let rt = 0;
  window.addEventListener("resize", () => {
    if(app.current !== "party") return;
    clearTimeout(rt); rt = setTimeout(() => { if(app.current === "party" && seen !== world.clientWidth + "x" + world.clientHeight) move(); }, 220);
  });
  function move(){
    const was = geo; lay(); if(cake) dress();
    world.querySelectorAll(".bowl").forEach((b, i) => put(b, bowlAt(i), .8));
    picks.forEach((b, i) => put(b, seat(i, picks.length)));
    const row = [...on].sort((a, b) => a.place - b.place);
    row.forEach((b, i) => put(b, b.classList.contains("on") ? slot(b.place) : seat(i, row.length, .92)));
    world.querySelectorAll(".float").forEach(b => put(b, { ...b.at, x: b.at.x / was.W * geo.W, y: b.at.y / was.H * geo.H }, 1.24));
    cake && cake.querySelectorAll(".sprinkle").forEach(s => { s.dataset.y = geo.base - (was.base - s.dataset.y) / was.w * geo.w; s.style.top = s.dataset.y - geo.top + "px"; });
  }

  /* the same party, solid: see cake.js */
  const solid = birthday(world, () => geo);
  let down = () => {};

  return {
    enter(){ life++; cakes = 0; app.show("party"); app.wear("party", world); bake(); down(); down = real(app, "party", world, solid); },
    freeze(){ V.hush(); clearTimeout(askT); clearTimeout(idleT); },
    thaw(){ if(phase === "candles"){ unanswered = 0; if(!telling) soon(1200); } else if(again) again(); },
    leave(){ down(); life++; phase = ""; clear(); fingers.clear(); world.classList.remove("dusk"); }
  };
}
