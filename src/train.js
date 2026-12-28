/* The letter train.
 *
 * This replaced a shape-sorter: drag one small card into the right hole. A
 * three-year-old's drags mostly do not arrive, so what he was practising was
 * failing to drag.
 *
 * Now it is all taps. A train pulls in with a letter painted on each wagon, the
 * letters are standing waiting, she calls one, and he taps it: it says its name and
 * jumps into its OWN wagon. Then he sets the train off, which is what he came for: the country goes
 * by, they vanish into a hill, and they come out somewhere else.
 *
 * She asks for one letter after another until they are all aboard, straight away: he
 * should never sit looking at a train that has gone quiet. Only the first one of a trip
 * says anything about what he knows, because after that there are fewer to choose from.
 * If he taps another, it says who it is and stays on the platform, and she asks again.
 * Two of those and the right one hops, with its wagon lit. (Until 23 December 2026 the
 * wrong one got on as well, so the train filled up and left whatever he tapped: he was
 * being paid for not listening.)
 * A letter he is only just meeting has its wagon lit up; after that he has to listen.
 * Once a grown-up has typed his name, every third train spells it.
 *
 * Everything else on the screen answers as well: the sky, the grass, the sun.
 */
import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as L from "./learn.js";
import { makeAsk } from "./ask.js";
import { friend, jiggle, picture, suitFor, wordFor, HUES } from "./art.js";
import { real } from "./stage.js";
import { railway } from "./rail.js";
import { funny, play } from "./silly.js";

/* where the tunnel comes out. The colours are in style.css */
const PLACES = ["meadow", "seaside", "autumn", "night", "snow"];
const TRIPS = 2;                /* in a round: there, and on to somewhere else */
const PAINT = ["#dd5347", "#3d7fa8", "#4f9d4b", "#8a5cc2", "#e08a2e"];

const wheel = (x, y, r) => `<g class="wheel"><circle cx="${x}" cy="${y}" r="${r}" fill="#3b352e"/>
  <circle cx="${x}" cy="${y}" r="${r * .62}" fill="#f6d87a"/>
  <path d="M${x - r * .6} ${y}h${r * 1.2}M${x} ${y - r * .6}v${r * 1.2}" stroke="#3b352e" stroke-width="3"/></g>`;

const engineSvg = c => `<svg viewBox="0 0 120 120" aria-hidden="true">
  <path d="M78 34l-5-24h24l-5 24z" fill="#3b352e"/><rect x="69" y="5" width="32" height="9" rx="4" fill="#f6d87a"/>
  <rect x="40" y="34" width="68" height="50" rx="20" fill="${c}"/>
  <rect x="6" y="14" width="50" height="70" rx="8" fill="${c}"/>
  <rect x="0" y="6" width="62" height="12" rx="6" fill="#3b352e"/>
  <rect x="16" y="27" width="30" height="27" rx="6" fill="#dff1fb"/>
  <circle cx="64" cy="31" r="7" fill="#f6d87a"/>
  <circle cx="108" cy="56" r="8" fill="#fff3bf" stroke="#3b352e" stroke-width="3"/>
  <path d="M100 84h12l8 18H96z" fill="#3b352e"/><rect x="4" y="80" width="104" height="11" rx="4" fill="#3b352e"/>
  ${wheel(30, 100, 18)}${wheel(82, 103, 15)}</svg>`;

const wagonSvg = (ch, c) => `<svg viewBox="0 0 100 62" aria-hidden="true">
  <rect x="-6" y="34" width="112" height="6" fill="#3b352e"/>
  <path d="M4 2h92l-6 42H10z" fill="${c}"/><rect x="0" y="0" width="100" height="8" rx="4" fill="#fff" opacity=".4"/>
  <text x="50" y="38" text-anchor="middle" font-size="40" fill="#fff">${ch}</text>
  ${wheel(26, 49, 12)}${wheel(74, 49, 12)}</svg>`;

export function makeTrain(app){
  const world = app.$("#train");
  let life = 0, phase = "", crowd = [], wagons = [], train = null, engine = null;
  let target = null, last = null, trips = 0, round = 0, idle = 0, puffs = 0, auto = 0, size = {};
  let place = 0, spelling = false, sound = false;
  let wanted = null;                  /* the letter this train was made up for */
  let asks = 0;
  let finds = 0, telling = 0;         /* which one she is telling him about: she asks for the next once it is told and has done its joke, and only once */
  const q = makeAsk(app, V.mayStop);             /* what counts as an answer: ask.js */
  let fair = false;                   /* everybody was still waiting when she asked, so it was a real choice */

  /* his name, if it is one the train can carry */
  const hisName = () => {
    const l = (app.state.name || "").trim().split(/\s+/)[0].toUpperCase().split("");
    const most = world.clientWidth > 700 ? 7 : 5;
    return l.length >= 2 && l.length <= most && l.every(c => L.AZ.includes(c)) ? l : null;
  };

  const choose = () => {
    const name = trips % 3 === 1 && hisName();
    spelling = !!name;
    sound = false;
    if(name) return name;
    const s = app.state;
    const next = L.question(s, last); wanted = next.ch; sound = next.sound;      /* the first one is one he knows, as in the other games */
    return L.shuffle(next.group);
  };

  function measure(n){
    const W = world.clientWidth, H = world.clientHeight;
    const rail = H * .52;
    const u  = Math.min(W / (n + 1.3), rail / 2, 170);
    const cu = Math.min(W / (n - .05), (H - rail) * .8 / 1.3, 200);
    size = { W, H, rail, u, cu };
  }

  function build(letters){
    world.querySelectorAll(".train,.waiting").forEach(e => e.remove());
    measure(letters.length);
    const { u, W, rail, H, cu } = size;
    const c = trips % PAINT.length;

    train = document.createElement("div");
    train.className = "train";
    train.style.cssText = `top:${rail - u * 1.2}px;height:${u * 1.2}px;` +
      `left:${(W - u * (letters.length + 1.2)) / 2}px`;
    wagons = letters.map((ch, i) => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "wagon"; el.style.width = u + "px";
      el.setAttribute("aria-label", "Wagon " + L.big(ch));      /* the big one is on the wagon, whichever of the two gets in */
      el.innerHTML = `<span class="seat" style="width:${u * .84}px;height:${u * 1.09}px"></span>` +
                     wagonSvg(L.big(ch), PAINT[(c + i + 1) % PAINT.length]);
      const w = { ch, el, seat: el.firstChild, full: false, taken: false };
      el.addEventListener("pointerdown", e => { e.preventDefault(); tapWagon(w); });
      train.appendChild(el);
      return w;
    });
    engine = document.createElement("button");
    engine.type = "button"; engine.className = "engine"; engine.style.width = u * 1.2 + "px";
    engine.setAttribute("aria-label", "Blow the whistle");
    engine.innerHTML = engineSvg(PAINT[c]);
    engine.addEventListener("pointerdown", e => { e.preventDefault(); tapEngine(); });
    train.appendChild(engine);
    world.appendChild(train);

    crowd = L.shuffle(letters).map((ch, i) => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "waiting";
      el.setAttribute("aria-label", "Letter " + ch);
      const hue = HUES[(trips * 3 + i * 2 + 1) % HUES.length];
      el.innerHTML = friend(ch, hue);
      const x = W / 2 + (i - (letters.length - 1) / 2) * Math.min(cu * 1.1, W / letters.length);
      el.style.cssText = `width:${cu}px;height:${cu * 1.3}px;left:${x - cu / 2}px;` +
        `top:${rail + (H - rail) * .54 - cu * .65}px;animation-delay:${i * .12}s`;
      const f = { ch, el, hue, gone: false };
      el.addEventListener("pointerdown", e => { e.preventDefault(); tapFriend(f); });
      world.appendChild(el);
      return f;
    });
  }

  /* ---------- steam ---------- */
  function puff(){
    if(app.reduced || !engine) return;
    const a = engine.getBoundingClientRect(), b = world.getBoundingClientRect();
    if(a.left > b.right) return;
    const p = document.createElement("i"), s = size.u * (.22 + Math.random() * .16);
    p.className = "puff";
    p.style.cssText = `width:${s}px;height:${s}px;left:${a.left - b.left + a.width * .71 - s / 2}px;top:${a.top - b.top - s * .6}px`;
    world.appendChild(p);
    setTimeout(() => p.remove(), 1300);
  }
  function roll(on){
    clearInterval(puffs);
    if(train) train.classList.toggle("rolling", on);
    if(on) puffs = setInterval(() => { puff(); S.chug(); }, 270);
  }

  function slide(from, to, ms, easing){
    if(app.reduced) return V.wait(300);
    const a = train.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
                            { duration: ms, easing, fill: "both" });
    return a.finished.catch(() => {});
  }

  /* ---------- one trip ---------- */
  async function trip(){
    const me = life;
    phase = "arrive"; target = null; telling = 0; q.stop();
    build(choose());
    roll(true);
    V.next(() => me === life && phase === "arrive", spelling ? V.named("look") || V.named("call") : trips % 3 === 2 ? V.named("turn") : V.has("react-here"));
    await slide(-size.W * 1.1, 0, 1700, "cubic-bezier(.2,.7,.3,1)");
    if(me !== life) return;
    roll(false); S.clunk();
    phase = "load";
    await V.wait(200);
    await finishing();
    if(me !== life || phase !== "load") return;
    if(!target) ask();
    nudgeLater();
  }

  /* never start a sentence on top of the last one */
  const finishing = () => V.done();

  function ask(){
    telling = 0;
    const left = crowd.filter(f => !f.gone).map(f => f.ch);
    if(!left.length) return;
    /* a name is spelled in order, so she asks for the next letter of it */
    target = spelling ? wagons.find(w => !w.taken).ch : left.includes(wanted) ? wanted : left[Math.floor(Math.random() * left.length)];
    fair = left.length > 1 && (spelling || left.length === crowd.length);
    /* spelling his name goes by name, so it can't count for a letter whose sound he is on */
    const s = app.state;
    q.start(target, !spelling && L.bySound(s, target), fair && (!spelling || s.set.includes(target) && L.card(s.hist, target).box < L.SOUND), left.length);
    askFor(target);
    nudgeLater();
  }
  async function askFor(ch){
    const me = life;
    const mine = ++asks, still = () => me === life && phase === "load" && ch === target && mine === asks;
    const owed = q.held(c => crowd.some(f => f.ch === c && !f.gone));
    if(owed){ jiggle(crowd.find(f => f.ch === owed && !f.gone).el.firstChild, app.reduced); await V.say(V.letterClip(owed)); await V.wait(300); await finishing(); if(!still()) return; }
    const ok = await V.question(ch, q.sound, q.asking(still), () => { if(still() && q.shown()) light(ch); });      /* its wagon lights up as she says it */
    /* something cut her off: she asks again */
    if(!ok && still()){ await V.wait(1400); if(still() && !V.talking() && !document.hidden) askFor(ch); }
  }

  function light(ch){
    const w = wagons.find(w => w.ch === ch && !w.taken);
    if(w){ w.el.classList.add("wanted"); jiggle(w.el, app.reduced); }
  }
  /* this one! */
  function hint(){
    q.helped = true; light(target);
    const f = crowd.find(f => f.ch === target && !f.gone); if(f) f.el.classList.add("called");      /* a light on it, and it hops until he comes */
  }

  /* Nobody has touched anything for a while: they all hop, so it is plain that these are
     for tapping, and which one is still his to find. She asks again every other time, and
     only after that does the right one hop by itself. */
  function nudgeLater(n = 0){
    clearTimeout(idle);
    if(n > 5) return;            /* nobody there: wait quietly until he touches it */
    const me = life;
    idle = setTimeout(() => {
      if(me !== life || phase !== "load" || document.hidden) return;
      /* The last one is still doing its joke. She used to ask for the next in the middle of it,
         and again when it was over: quick as he was, he had found that one by then, and its name was cut off. */
      if(!target){ if(V.talking() || telling && !n) return nudgeLater(n + 1); return ask(); }
      if(n > 2) hint(); else for(const f of crowd) if(!f.gone) jiggle(f.el.firstChild, app.reduced);
      if(n % 2 && !V.talking()) askFor(target);
      nudgeLater(n + 1);
    }, 4500);
  }

  async function tapFriend(f){
    if(f.gone) return;
    if(phase !== "load" || !target){          /* still pulling in, or she hasn't called one yet: it answers anyway */
      jiggle(f.el.firstChild, app.reduced);
      if(!V.label(f.ch)){ S.drop(); q.hold(f.ch); }
      return;
    }
    const me = life, s = app.state, how = q.tap(f.ch), real = fair, asked = q.sound;
    if(how === "early"){ jiggle(f.el.firstChild, app.reduced); if(!q.heard && !V.talking()) askFor(target); return; }      /* he hasn't heard which one yet: she finishes asking */
    if(how === "wrong" || how === "told"){      /* told: she had only got to "Where is the..." */
      if(how === "wrong") S.bonk(); jiggle(f.el.firstChild, app.reduced);
      if(q.helped) hint();
      nudgeLater();
      const mine = ++asks;                    /* whatever she was in the middle of asking, this is the one that asks again */
      await V.say(...V.called(f.ch, asked && how === "wrong")); await V.wait(500); await finishing();
      if(me === life && phase === "load" && target && mine === asks && !document.hidden) askFor(target);
      return;
    }
    f.gone = true; const turn = telling = ++finds;
    for(const x of crowd) x.el.classList.remove("called");
    f.el.style.pointerEvents = "none";
    if(real){ s.round++; last = target; }
    const joke = real && !spelling ? funny(q.how) : "";
    target = null;
    app.save();
    for(const w of wagons) w.el.classList.remove("wanted");
    S.drop(); S.sparkle();
    const lastOne = crowd.every(x => x.gone);
    const w = wagons.find(x => x.ch === f.ch && !x.taken); let due = false;        /* due: she is at its word, and it is still in the air */
    w.taken = true;
    const spoken = V.found(f.ch, L.tellSound(s), real ? V.cheer(s.praise, q.how, q.need()) : null, s.sayWord ? V.wordClip(wordFor(f.ch)) : null,
      () => { if(w.full) jiggle(w.seat.firstChild, app.reduced); }, () => { due = true; if(w.full) showWord(w); });          /* the rest sparkle: praise every time would only hold him up, and the last one was no choice at all */
    nudgeLater();

    await hop(f.el, w.seat);
    if(me !== life) return;
    f.el.remove();
    w.seat.innerHTML = friend(f.ch, f.hue, suitFor(f.ch));
    w.full = true;
    if(due) showWord(w);
    S.clunk();
    jiggle(w.el, app.reduced);
    const silly = async () => { if(joke && me === life && !target) await play(w.seat.firstChild, joke, app.reduced); };
    if(lastOne){ await spoken; await silly(); if(me === life) ready(); }
    else { await spoken; if(joke) await silly(); else await V.wait(250); await finishing(); if(me === life && phase === "load" && turn === telling) ask(); }
  }

  /* its picture, on the word: over its head, or it is the picture itself */
  const SHOWN = 1200;                /* gone again by the time she asks for the next one */
  function showWord(w){
    const f = w.seat.firstChild;
    if(suitFor(w.ch)){ f.classList.add("dressed"); setTimeout(() => f.classList.remove("dressed"), SHOWN); return; }
    const p = picture(wordFor(w.ch)); if(!p) return;
    const r = w.seat.getBoundingClientRect(), o = world.getBoundingClientRect(), k = r.width * 1.25, e = document.createElement("i");
    /* sideways on a phone there is no sky to put it in: then it goes under the wagon */
    const over = r.y - o.y - world.clientTop - k * 1.02, y = over > 0 ? over : w.el.getBoundingClientRect().bottom - o.y - world.clientTop + 4;
    e.className = "treat"; e.innerHTML = p;
    e.style.cssText = `left:${r.x - o.x - world.clientLeft + r.width / 2 - k / 2}px;top:${y}px;width:${k}px;height:${k}px;font-size:${k * .84}px`;
    world.appendChild(e); setTimeout(() => e.remove(), SHOWN);
  }

  function hop(el, seat){
    if(app.reduced) return Promise.resolve();
    const a = el.getBoundingClientRect(), b = seat.getBoundingClientRect();
    const dx = b.left + b.width / 2 - a.left - a.width / 2;
    const dy = b.top + b.height / 2 - a.top - a.height / 2;
    const k = b.width / a.width, up = Math.min(dy, 0) - a.height * .5;
    el.style.zIndex = 5;
    return el.animate([
      { transform: "translate(0,0) scale(1.12,.82)", offset: 0 },
      { transform: `translate(${dx * .55}px,${up}px) scale(${(1 + k) / 2})`, offset: .55, easing: "ease-in" },
      { transform: `translate(${dx}px,${dy}px) scale(${k})`, offset: 1 }
    ], { duration: 720, easing: "ease-out", fill: "forwards" }).finished.catch(() => {});
  }

  /* All aboard. He sends it off; if he does not, it goes by itself. */
  function ready(){
    phase = "ready";
    clearTimeout(idle);
    engine.classList.add("go");
    const me = life;
    finishing().then(() => { if(me === life && phase === "ready") V.say(V.has("react-ready")); });      /* he may have just touched a wagon */
    goesAlone();
  }
  function goesAlone(){ const me = life; clearTimeout(auto); auto = setTimeout(() => { if(me === life && phase === "ready") depart(); }, 6000); }

  /* ---------- the ride ----------
   * The train stays where it is and the country goes past, each layer at its
   * own speed. The layers are CSS loops that sit paused until they are wanted. */
  let scenery = [], rate = 0, ramp = 0, boost = 0;
  const pace = () => Math.max(1, Math.min(2.4, size.W / 420));
  function setRate(r){
    rate = r;
    for(const a of scenery){ a.playbackRate = Math.max(.001, r * pace()); if(r > .02) a.play(); else a.pause(); }
  }
  function goTo(to, ms = 900){
    if(app.reduced) return;
    clearInterval(ramp);
    const from = rate, t0 = performance.now();
    ramp = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      setRate(from + (to - from) * k);
      if(k >= 1) clearInterval(ramp);
    }, 40);
  }
  const speed = () => 240 * pace();                   /* what the near ground does, px a second */

  async function depart(){
    const me = life;
    clearTimeout(auto);
    phase = "go";
    engine.classList.remove("go"); world.querySelectorAll(".treat").forEach(e => e.remove());
    S.toot(); puff();
    await V.wait(650);
    if(me !== life) return;

    roll(true);
    scenery = world.getAnimations ? world.getAnimations({ subtree: true }).filter(a => /^go-/.test(a.animationName || "")) : [];
    setRate(0); goTo(1);
    world.querySelectorAll(".flower,.balloon").forEach(blowPast);

    /* she reads off who is on board, and each one jumps as it is called */
    await readOff(me);
    if(me !== life) return;
    await V.wait(app.reduced ? 200 : 500);
    if(me !== life) return;
    await tunnel(me);
    if(me !== life) return;
    V.next(() => me === life, V.has(["react-lookatthat", "react-wow", "react-ooh"][trips % 3]));
    await V.wait(1500);
    if(me !== life) return;

    S.toot(); goTo(0, 1500);
    await slide(0, size.W * 1.15, 1900, "cubic-bezier(.5,0,.9,.6)");
    if(me !== life) return;
    roll(false); clearTimeout(boost); clearInterval(ramp); setRate(0);
    trips++; round++;
    await V.wait(150);
    if(me !== life) return;
    if(round >= TRIPS) app.roundOver("train"); else trip();
  }

  async function readOff(me){
    await finishing();           /* let "ready!" finish if he was quick */
    if(me !== life) return;
    for(const w of wagons){
      jiggle(w.seat.firstChild, app.reduced);
      if(!await V.next(() => me === life, V.letterClip(w.ch))) return;
    }
    if(spelling) await V.next(() => me === life, V.named("call"));
  }

  /* Into the hill, and out in another country. Drawn flat, the hill fills the whole
     screen for a moment and the scenery is swapped behind it. In 3D the hill only has to
     hide the train: then we are inside with it, by lamplight, and the hill waits. */
  const INSIDE = 2600;
  async function tunnel(me){
    const swap = () => { place = (place + 1) % PLACES.length; world.dataset.place = PLACES[place]; };
    if(app.reduced){ swap(); return; }
    const { W, u } = size, wide = W * 2.5;
    const hill = document.createElement("i");
    hill.className = "tunnel";
    hill.style.cssText = `width:${wide}px;border-radius:${W * .3}px ${W * .3}px 0 0/60% 60% 0 0;--door:${u * 2.2}px`;
    world.appendChild(hill);
    const ms = (W + wide) / 240 * 1000;      /* setRate gives it the same pace as the ground */
    const a = hill.animate([{ transform: `translateX(${W}px)` }, { transform: `translateX(${-wide}px)` }], { duration: ms, fill: "both" });
    scenery.push(a); setRate(rate);                        /* "faster!" hurries the hill along too */
    const at = async t => { while(me === life && a.currentTime < ms * t && a.playState !== "finished") await V.wait(40); return me === life; };
    if(!await at(.24)) return;
    S.toot();
    if(!await at(.5)) return;
    if(world.classList.contains("real")){
      scenery = scenery.filter(x => x !== a); a.pause(); world.classList.add("inside");
      setTimeout(() => { if(me === life) S.toot(); }, 900);
      await V.wait(500); if(me !== life) return;
      swap(); await V.wait(INSIDE); if(me !== life) return;
      world.classList.remove("inside"); await V.wait(240); if(me !== life) return;
      a.play(); scenery.push(a); setRate(rate);
    } else swap();
    await a.finished.catch(() => {});
    scenery = scenery.filter(x => x !== a); hill.remove();
  }

  function tapEngine(){
    if(phase === "ready") return depart();
    S.toot(); puff();
    jiggle(engine.firstChild, app.reduced);
    if(phase === "go" && rate > .5){                  /* faster! */
      goTo(1.9, 250);
      clearTimeout(boost);
      const me = life;
      boost = setTimeout(() => { if(me === life && rate > 1) goTo(1, 600); }, 1100);
    }
  }

  /* ---------- everything answers ---------- */
  function thing(cls, x, y, html, ms){
    const e = document.createElement("i");
    e.className = cls; e.innerHTML = html || "";
    e.style.left = x + "px"; e.style.top = y + "px";
    world.appendChild(e);
    setTimeout(() => e.remove(), ms);
    return e;
  }
  /* things standing in the grass go past with it */
  function blowPast(e){
    if(app.reduced) return;
    e.animate([{ translate: "0 0" }, { translate: -size.W * 1.3 + "px 0" }], { duration: size.W * 1.3 / speed() * 1000, fill: "forwards" });
  }
  function flower(x, y){
    if(world.querySelectorAll(".flower").length > 14) world.querySelector(".flower").remove();
    const h = PLACES[place] === "snow" ? 205 : [340, 48, 280, 15, 200][Math.floor(Math.random() * 5)];
    const petals = [0, 72, 144, 216, 288].map(a => `<ellipse cx="20" cy="9" rx="7" ry="9" transform="rotate(${a} 20 20)"/>`).join("");
    const f = thing("flower", x, y, `<svg viewBox="0 0 40 40"><g fill="hsl(${h} 85% 76%)">${petals}</g><circle cx="20" cy="20" r="6" fill="#ffd23f"/></svg>`, 9000);
    if(rate > .5) blowPast(f);
    S.drop();
  }
  function balloon(x, y){
    const h = [4, 48, 145, 205, 328][Math.floor(Math.random() * 5)];
    const b = thing("balloon", x, y, `<svg viewBox="0 0 60 90"><path d="M30 62q8 12 0 26" stroke="#fff" stroke-width="2" fill="none"/><path d="M26 66h8l-4-7z" fill="hsl(${h} 75% 52%)"/><ellipse cx="30" cy="32" rx="25" ry="30" fill="hsl(${h} 80% 62%)"/><ellipse cx="21" cy="20" rx="6" ry="9" fill="#fff" opacity=".6"/></svg>`, 6000);
    b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); S.pop(1); b.remove(); if(!target) V.reactIfQuiet("pop"); });
    S.drop();
  }
  function rain(cloud){
    const c = cloud.getBoundingClientRect(), b = world.getBoundingClientRect();
    if(!app.reduced) for(let i = 0; i < 12; i++){
      const d = thing("rain", c.left - b.left + Math.random() * c.width, c.bottom - b.top, "", 1500);
      d.style.animationDelay = Math.random() * .5 + "s"; d.style.setProperty("--fall", size.H * .4 + "px");
    }
    S.splash();
  }
  world.addEventListener("pointerdown", e => {
    if(e.target.closest("button")) return;
    e.preventDefault();
    if(phase === "load") nudgeLater();
    if(e.target.classList.contains("sunny")){ jiggle(e.target, app.reduced); S.sparkle(); if(!target) V.reactIfQuiet("tickle"); return; }
    if(e.target.classList.contains("cloud")) return rain(e.target);
    const b = world.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if(y > size.rail + 20) flower(x, y); else balloon(x, y);
  });

  /* only while there is one to find: not over what she is telling him about the last one */
  app.$("#trainAgain").addEventListener("click", () => { if(phase === "load" && target){ V.hush(); askFor(target); nudgeLater(); } });

  function tapWagon(w){
    if(w.full) jiggle(w.seat.firstChild, app.reduced);
    else jiggle(w.el, app.reduced);
    if(target || !V.label(w.ch)) S.tick(3);          /* not while she wants one of them, or is reading off who is on board */
  }

  /* turning the tablet round: start the trip again at the new size */
  let rt = 0;
  window.addEventListener("resize", () => {
    if(app.current !== "train") return;
    clearTimeout(rt);
    rt = setTimeout(() => {
      if(app.current !== "train" || (size.W === world.clientWidth && size.H === world.clientHeight)) return;
      stop(); trip();
    }, 250);
  });

  function stop(){
    life++;
    clearTimeout(idle); clearTimeout(auto); clearInterval(puffs); clearInterval(ramp); clearTimeout(boost);
    setRate(0); scenery = []; world.classList.remove("inside");
    world.querySelectorAll(".train,.waiting,.puff,.tunnel,.flower,.balloon,.rain,.treat").forEach(e => e.remove());
    train = engine = null; crowd = []; wagons = [];
  }
  /* the same train, solid: see rail.js */
  const solid = railway(world, { rate: () => rate, speed, fast: () => .8 });
  let down = () => {};

  return {
    enter(){ stop(); round = 0; app.show("train"); trips = app.wear("train", world) * TRIPS; place = trips % PLACES.length;      /* on from where he got to last time, whichever day that was */
      world.dataset.place = PLACES[place]; trip(); down(); down = real(app, "train", world, solid); },
    freeze(){ V.hush(); clearInterval(puffs); clearTimeout(idle); clearTimeout(auto); },
    thaw(){ if(phase === "load"){ if(target) askFor(target); nudgeLater(); } if(phase === "ready") goesAlone(); if(train && train.classList.contains("rolling")) roll(true); },
    leave(){ stop(); down(); }
  };
}
