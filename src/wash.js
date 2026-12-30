/* Bath time: somebody is in the foam. Who is it?
 *
 * A heap of foam in the tub, and two eyes looking out of it. He wipes it away, and bit by bit
 * he sees who is in there. Any movement does it, and so do taps: scribbling is what he is good at.
 *
 * Until 29 December 2026 it was a muddy letter. It stood there in its own shape and she had said
 * its name before he touched it, so there was nothing to find out: two seconds of scrubbing, and
 * then seven of watching. Now it is a guess. Children of three and of five remembered more of what
 * they had first had a guess at than of what they were simply told (docs/teaching-model.md, 6i),
 * so she waits until he can see who it is, and a moment longer, and he may say it before she does.
 * One he is only just meeting he can't guess. That one she names as soon as some of it shows,
 * and again when it is out.
 *
 * Nothing here can be got wrong, nobody asks him anything, and there is always another one. The
 * clean ones are pegged on a line, so he can see what he has done, and the next heap is already
 * coming up. When the line is full he touches them and they jump back in, and she calls each by its name.
 */
import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as L from "./learn.js";
import * as F from "./foam.js";
import { friend, jiggle, picture, wordFor, HUES, GLYPH, lineOf, suitFor } from "./art.js";
import { tell, sayIt } from "./tell.js";
import { real } from "./stage.js";
import { bathroom, inRow, TINT } from "./bath.js";
import { funny, play } from "./silly.js";

const SOME = .20;                         /* something of it shows */
const ENOUGH = { fresh: .50, known: .70 };      /* and now he can see who it is: the shower does the rest. One he knows he gets longer to guess */
const GUESS = 900;                        /* it stands there, and she says nothing yet */
const DUCK = .34;                         /* the duck was in there as well */
const SIDE = 45, HEM = 12;                /* the foam goes further than the letter: on both sides, and into the water */
const FOOT = 118 / 130;                   /* this far down a letter the water begins */

/* where a letter is: a grid over it, painted with the same numbers as friend() */
export function spread(ch){
  const o = document.createElement("canvas"), points = []; o.width = GLYPH.w; o.height = GLYPH.h;
  const q = o.getContext("2d", { willReadFrequently: true });
  q.font = `800 ${GLYPH.size}px "Baloo 2",ui-rounded,sans-serif`; q.textAlign = "center"; q.fillText(ch, GLYPH.x, lineOf(ch));
  const d = q.getImageData(0, 0, GLYPH.w, GLYPH.h).data;
  for(let y = 2; y < GLYPH.h; y += 5) for(let x = 2; x < GLYPH.w; x += 5) if(d[(y * GLYPH.w + x) * 4 + 3] > 120) points.push([x, y]);
  return points;
}

export function makeWash(app){
  const world = app.$("#wash"), spot = world.querySelector(".spot"), sponge = world.querySelector(".sponge");
  const duck = world.querySelector(".duck"), shower = world.querySelector(".shower");

  let life = 0, ch = null, called = [], last = null, clean = false, box = null;
  let foam = null, eyes = [], cv = null, g = null, k = 1, raf = 0;
  let voice = null, idle = 0, sudsAt = 0, hue = 0, turns = 0, shows = 0, seen = "";
  let fresh = false, met = false, his = false, nth = 0, duckIn = -1, poked = false, letGo = null, still = false, dabAt = 0;
  const fingers = new Map();          /* he uses both hands; each rubs its own path */
  let dried = [];                     /* on the line, and still there if he comes back */

  /* ---------- the washing line ---------- */
  const line = document.createElement("div");
  line.className = "line";
  world.insertBefore(line, spot);
  const wide = () => world.clientWidth > world.clientHeight * 1.2;
  const pegs = () => (wide() ? [.07, .18, .29, .71, .82, .93] : [.125, .375, .625, .875]);
  function peg(i){
    const W = world.clientWidth, H = world.clientHeight, at = pegs();
    const w = wide() ? Math.min(W * .1, H * .26 / 1.3) : Math.min(box.y * .8 / 1.3, W * .2);
    return { x: at[i] * W, y: 14 + w * .42, w };
  }
  function drawLine(){
    line.innerHTML = '<i class="rope"></i>';
    dried.forEach((d, i) => {
      if(d.going) return;                               /* still on its way up */
      const p = peg(i), b = document.createElement("button");
      b.type = "button"; b.className = "pegged";
      b.setAttribute("aria-label", "Letter " + d.ch);
      b.style.cssText = `width:${p.w}px;height:${p.w * 1.3}px;left:${p.x - p.w / 2}px;top:${p.y - p.w * .65}px;animation-delay:${-i * .7}s`;
      b.innerHTML = friend(d.ch, d.hue); b.ch = d.ch;
      b.addEventListener("pointerdown", e => {
        e.preventDefault(); e.stopPropagation(); if(letGo && letGo(b)) return;
        jiggle(b.firstChild, app.reduced); S.drop();
        V.label(d.ch);
      });
      line.appendChild(b);
    });
  }

  /* ---------- somebody new in the foam ---------- */
  function next(){
    const me = life, here = () => me === life && !clean;
    clean = met = his = poked = false; letGo = null; fingers.clear(); shows = 0; nth++;
    /* There is always a peg free for this one: turned upright, the line has room for fewer.
       And it is one that isn't up there yet, if he has enough letters for that. */
    const room = pegs().length - 1; if(dried.length > room) dried = dried.slice(-room);
    const up = dried.map(d => L.big(d.ch)), others = app.state.set.filter(c => !up.includes(L.big(c)));
    ch = L.pick(app.state.hist, others.length ? others : app.state.set, app.state.round, last) || app.state.set[0];
    last = ch; hue = HUES[(turns++ * 5 + 1) % HUES.length]; fresh = L.isNew(app.state.hist, ch);

    const W = world.clientWidth, H = world.clientHeight;
    seen = W + "x" + H;
    const w = Math.min(W * .84, H * .7 / 1.3, 460), h = w * 1.3;
    box = { x: (W - w) / 2, y: H * .9 - h, w, h };
    sponge.style.width = Math.max(64, w * .27) + "px";                  /* as big as what it wipes: it was wider, and left foam where it had been */
    spot.className = "spot";
    spot.style.cssText = `left:${box.x}px;top:${box.y}px;width:${w}px;height:${h}px`;
    spot.innerHTML = friend(ch, hue, suitFor(ch)) + "<canvas></canvas>";
    lather();
    drawLine();

    /* the foam comes up out of the water, and then two eyes over the top of it */
    S.fizz();
    if(!app.reduced){
      spot.firstChild.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(0)", offset: .42 }, { transform: "scale(.97,1.08)", offset: .8 }, { transform: "none" }], { duration: 820, easing: "ease-out" });
      setTimeout(() => { if(here()) S.hop(); }, 360);
    }
    called = V.called(ch, L.bySound(app.state, ch));     /* its sound too, once he is on to sounds */
    voice = V.dragVoice(V.letterClip(ch), 520, 1500);
    V.next(here, nth === 1 ? V.has(duckIn < 0 ? "react-hello" : "react-uhoh") /* uh oh: where is the duck? */ : turns % 3 === 1 ? V.named("look") : null);
    rest(); waitForHim(3000);
  }

  /* The heap that lies on this letter. The rules are in foam.js */
  function lather(){
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv = spot.querySelector("canvas"); g = cv.getContext("2d");
    cv.width = Math.round(box.w * dpr * (1 + SIDE / 50)); cv.height = Math.round(box.h * dpr * (1 + HEM / GLYPH.h)); k = box.w * dpr / GLYPH.w;

    eyes = [...spot.querySelectorAll(".eyes circle")].filter(c => +c.getAttribute("r") > 11).map(c => [+c.getAttribute("cx"), +c.getAttribute("cy")]);
    foam = F.heap(spread(ch), eyes, performance.now()); stir();
  }

  /* The flat foam, on the canvas over the letter. In 3D bath.js draws the same heap, and nobody sees this one */
  const stir = () => { if(!raf) raf = requestAnimationFrame(paint); };
  function paint(){
    raf = 0; if(!foam || !g || world.classList.contains("real")) return;
    const now = performance.now(), order = b => b.off !== null ? 2 : +b.top; drip(now);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, SIDE * k, 0);
    for(const turn of [0, 1, 2]) for(const b of foam.balls) if(order(b) === turn){
      const p = F.at(b, now, app.reduced); if(!p || p[2] < .2) continue; const [x, y, r] = p, red = turn ? 0 : F.blush(b, now);
      g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fillStyle = turn ? "#fff" : "#f1f9fc"; g.fill(); if(red){ g.fillStyle = `hsla(${hue},85%,55%,${red * TINT * .8})`; g.fill(); } g.strokeStyle = "rgba(122,178,200,.42)"; g.lineWidth = .8; g.stroke();
      g.beginPath(); g.arc(x, y, r * .74, .1, 1.7); g.strokeStyle = "rgba(160,206,224,.55)"; g.lineWidth = r * .15; g.lineCap = "round"; g.stroke();
    }
    if(!app.reduced && F.busy(foam, now)) stir();
  }

  /* what falls into the water, and what comes down by itself: that may be the bit he was waiting for */
  function drip(now){
    const me = life; if(F.move(foam, now) && now - dabAt > 120){ dabAt = now; S.dab(); }
    if(his && !clean && F.shows(foam) >= enough()) setTimeout(() => { if(me === life && !clean) out(); });
  }
  const enough = () => fresh ? ENOUGH.fresh : ENOUGH.known;

  /* ---------- his finger ---------- */
  function scrub(cx, cy, tap, f){
    const o = world.getBoundingClientRect(), X = cx - o.left, Y = cy - o.top, now = performance.now();
    sponge.classList.remove("demo");
    sponge.style.transform = `translate(${X}px,${Y}px) translate(-50%,-50%) rotate(${(X + Y) % 30 - 15}deg)`;
    look(X, Y);
    if(!clean) f.got = (f.got | 0) + wipe(X, Y, tap, f, cx, cy);
    if(tap || now - sudsAt > 70){ sudsAt = now; suds(X, Y, clean || f.got ? 2 : 1); S.scrub(f.got); f.got = 0; }
  }
  function wipe(X, Y, tap, f, cx, cy){
    const x = (X - box.x) / box.w * GLYPH.w, y = (Y - box.y) / box.h * GLYPH.h, now = performance.now();
    let got = 0;
    if(tap){ got = F.rub(foam, x, y, now, { tap }); if(eyes.some(e => Math.hypot(e[0] - x, e[1] - y) < 15)) boo(); }
    else {
      const dx = x - f.x, dy = y - f.y, far = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(far / 5)), turn = Math.min(1, far / 9);
      if(far){ f.sx = (f.sx || 0) * (1 - turn) + dx / far * turn; f.sy = (f.sy || 0) * (1 - turn) + dy / far * turn; }          /* which way he is going: the foam piles up on that side */
      for(let i = 1; i <= n; i++) got += F.rub(foam, f.x + dx * i / n, f.y + dy * i / n, now, { far: far / n, hand: f });
    }
    f.x = x; f.y = y; stir();

    const part = F.shows(foam);
    if(part > SOME && !met){ met = true; if(fresh && cx != null) voice.start(cx, cy); else if(!fresh) V.reactIfQuiet("foam"); }
    if(duckIn >= 0 && nth >= duckIn && part > DUCK) duckOut();
    if(cx != null){ his = true; if(part >= enough()) out(); }
    return got;
  }

  function look(X, Y){
    if(!box) return;
    const dx = X - box.x - box.w / 2, dy = Y - box.y - box.h * .3, d = Math.max(1, Math.hypot(dx, dy));
    for(const p of spot.querySelectorAll(".pupil"))
      p.setAttribute("transform", `translate(${(dx / d * 4).toFixed(1)} ${(dy / d * 4).toFixed(1)})`);
  }
  /* he pokes it in the eye: down it goes, and up it comes again */
  function boo(){
    if(poked || app.reduced) return; const me = life; poked = true; S.boing();
    spot.firstChild.animate([{ transform: "none" }, { transform: "scaleY(.5)", offset: .22 }, { transform: "scaleY(.5)", offset: .6 }, { transform: "scale(.97,1.08)", offset: .84 }, { transform: "none" }], { duration: 760, easing: "ease-out" })
      .finished.catch(() => {}).then(() => { if(me === life) poked = false; });
    V.reactIfQuiet("tickle");
  }

  function bit(cls, css, ms){
    const b = document.createElement("i");
    b.className = cls; b.style.cssText = css;
    world.appendChild(b);
    setTimeout(() => b.remove(), ms);
  }
  function suds(X, Y, n){
    if(app.reduced) return;
    for(let i = 0; i < n; i++){
      const s = 14 + Math.random() * 26;
      bit("suds", `width:${s}px;height:${s}px;left:${X + (Math.random() - .5) * 70 - s / 2}px;top:${Y + (Math.random() - .5) * 60 - s / 2}px`, 1000);
    }
  }

  /* ---------- there it is! ---------- */
  async function out(){
    const me = life, here = () => me === life, f = spot.firstChild;
    clean = true; voice.stop(); clearTimeout(idle);
    F.burst(foam, performance.now()); stir();
    spot.classList.add("clean"); shower.classList.add("on");
    S.splash(); S.sparkle(); rest();
    const under = shower.getBoundingClientRect().height * .8;       /* an SVG has no offsetHeight */
    if(!app.reduced) for(let i = 0; i < 18; i++)
      bit("rain", `left:${box.x + Math.random() * box.w}px;top:${under}px;animation-delay:${Math.random() * .4}s`, 1400);
    setTimeout(() => shower.classList.remove("on"), 1000);
    const show = () => { if(here() && !spot.querySelector(".pic")) spot.insertAdjacentHTML("beforeend", picture(wordFor(ch))); };
    if(!app.state.sayWord) show();                       /* and otherwise on the word itself */

    const c = app.state.hist[ch] || (app.state.hist[ch] = L.blank());
    c.seen = (c.seen | 0) + 1; c.last = app.state.round; L.played(app.state);
    app.state.round++;
    app.save();

    const his = (app.state.name || "").trim().toUpperCase()[0] === L.big(ch) && V.named("your");
    /* one she was naming as he rubbed: she gets to the end of that first */
    const heard = V.wait(fresh ? 0 : GUESS).then(() => V.done()).then(() => here() && tell(f, ch, { word: app.state.sayWord, here, onWord: () => { if(!suitFor(ch)) show(); } }))
      .then(whole => whole && his && V.next(here, his));
    await Promise.all([heard, V.wait(2600)]);
    if(!here()) return;
    if(dried.length === 1) await sayIt(spot, ch, here);      /* once in a bath: the second of them */
    if(!here()) return;
    await play(f, funny(), app.reduced);
    if(!here()) return;
    const last = dried.length + 1 >= pegs().length, up = hang();
    if(last){ await up; if(here()) await full(me); if(here()) app.roundOver("wash"); return; }
    await V.wait(app.reduced ? 0 : 300);                 /* he sees it go, and there is the next one already */
    if(here()) next();
  }

  /* up it goes, on to the line */
  async function hang(){
    const me = life, d = { ch, hue, going: true }, p = peg(dried.length), s = p.w / box.w, fly = document.createElement("div");
    dried.push(d); fly.className = "going"; fly.style.cssText = spot.style.cssText; fly.append(spot.firstChild); spot.innerHTML = ""; world.insertBefore(fly, spot);
    if(!app.reduced){
      S.drop();
      await fly.animate([
        { transform: "none" }, { transform: "scale(1.06,.9)", offset: .2 },
        { transform: `translate(${p.x - box.x - box.w / 2}px,${p.y - box.y - box.h / 2}px) scale(${s})` }
      ], { duration: 750, easing: "ease-in-out", fill: "forwards" }).finished.catch(() => {});
    }
    fly.remove(); d.going = false;
    if(me === life){ drawLine(); S.clunk(); }
  }

  /* A full line! Whoever he touches now jumps back into the bath. Splash! And she says who that was.
     If he only looks on they jump by themselves, one after another. When they are all in, that was a round. */
  async function full(me){
    const here = () => me === life, tells = V.makeLine(), all = [...line.querySelectorAll(".pegged")]; let left = all, since = performance.now(), alone = false;
    letGo = (b, his = true) => {
      if(!left.includes(b)) return false;
      left = left.filter(x => x !== b); alone = !his; const landed = jump(b, all.indexOf(b), all.length);
      tells.add(async () => { await landed; await V.done(); if(!here()) return; jiggle(b.firstChild, app.reduced); await V.say(V.letterClip(b.ch)); });       /* it hops as she says it: he may have sent four at once */
      return true;
    };
    S.sparkle(); all.forEach((b, i) => setTimeout(() => { if(here() && left.includes(b)) jiggle(b.firstChild, app.reduced); }, i * 90));
    V.next(() => here() && left.length === all.length, V.has("react-lookatthat"));       /* he has sent some in already: then their names matter more */
    while(here() && (left.length || tells.busy())){
      await V.wait(80);
      if(still || document.hidden || V.talking() || tells.busy()) since = performance.now();
      else if(performance.now() - since > (alone ? 400 : 2000)) letGo(left[0], false);
    }
    if(!here()) return;
    letGo = null; dried = [];
    all.forEach(b => { jiggle(b.firstChild, app.reduced); setTimeout(() => { if(here()) spray(b); }, 400); }); S.sparkle();
    V.next(here, V.has("react-splash"));
    await V.wait(1300); await V.done();                  /* whoever he touches now gets the whole of its name: the way home used to cut it off */
  }
  /* from the line into the water, where they stand in a row */
  async function jump(b, i, n){
    const me = life, W = world.clientWidth, H = world.clientHeight, gap = W * .68 / (n - 1), w = Math.min(gap * 1.32, H * .27), foot = world.classList.contains("real") ? inRow(H, box.y + box.h * FOOT) : H * .845;
    const x = W * .16 + gap * i, y = foot - w * 1.3 * FOOT, dx = x - b.offsetLeft - b.offsetWidth / 2, dy = y - b.offsetTop, k = w / b.offsetWidth;
    b.classList.add("off"); S.hop();
    const fall = app.reduced ? null : b.animate([{ transform: "none", easing: "ease-out" }, { transform: `translate(${dx * .2}px,-16px) scale(${1 + (k - 1) * .3})`, offset: .3, easing: "cubic-bezier(.5,0,.9,.6)" }, { transform: `translate(${dx}px,${dy}px) scale(${k})` }], { duration: 640, fill: "forwards" });
    if(fall) await fall.finished.catch(() => {}); if(me !== life) return;
    b.style.cssText += `;left:${x - w / 2}px;top:${y}px;width:${w}px;height:${w * 1.3}px`; b.classList.add("in"); if(fall) fall.cancel();
    S.splash(); S.plop(3); spray(b);
  }
  /* the water flies */
  function spray(b){
    if(app.reduced) return; const w = b.offsetWidth, x = b.offsetLeft + w / 2, y = b.offsetTop + b.offsetHeight * FOOT;
    for(let i = 0; i < 14; i++){ const a = (i + Math.random()) / 14 * 2 - 1, s = w * (.07 + Math.random() * .09); bit("spray", `width:${s}px;height:${s}px;left:${x + a * w * .3 - s / 2}px;top:${y - s}px;--dx:${a * w * .75}px;--up:${-w * (.45 + Math.random() * .75) * (1.15 - Math.abs(a) * .6)}px`, 760); }
  }

  /* ---------- the duck ----------
   * Now and then she isn't in her corner. She was in the foam all the time. */
  function hideDuck(on){ duck.classList.toggle("away", on); if(!on) duckIn = -1; }
  function duckOut(){
    hideDuck(false);
    const r = duck.getBoundingClientRect(), o = world.getBoundingClientRect(), dx = box.x + box.w * .74 - (r.x - o.x + r.width / 2), dy = box.y + box.h * .42 - (r.y - o.y + r.height / 2);
    duck.animate([{ translate: `${dx}px ${dy}px`, scale: .5, easing: "ease-out" }, { translate: `${dx * .8}px ${dy - box.h * .34}px`, scale: 1.05, offset: .4, easing: "ease-in" }, { translate: "0 0", scale: 1 }], { duration: 950 })
      .finished.catch(() => {}).then(() => { if(app.current === "wash"){ S.plop(3); jiggle(duck.firstElementChild, app.reduced); } });
    quack();
  }
  /* her quack, if she is not in the middle of telling him something. Tapped again while it is still quacking, it squeaks */
  function quack(){ const q = V.has("touch-duck"); if(q && !V.talking()) V.blurt(q); else { S.squeak(); return false; } return true; }

  /* ---------- the sponge ----------
   * It waits in the corner, and if he waits as well it shows him what it is for: it takes a
   * little of the foam off, and there is somebody. Never so much that he can see who. */
  function rest(){
    sponge.classList.remove("demo");
    sponge.style.transform = `translate(${world.clientWidth * .84}px,${world.clientHeight * .9}px) translate(-50%,-50%)`;
  }
  function show(){
    const me = life, f = {}, tease = () => F.shows(foam) < ENOUGH.fresh - .12;
    if(++shows > 3) return;            /* nobody there: wait quietly */
    if(fresh && shows > 1) V.next(() => me === life && !clean, ...called);
    if(app.reduced){ for(let i = 0; i < 5; i++) if(tease()) wipe(box.x + box.w * (.25 + i * .125), box.y + box.h * (.5 + shows * .1), true, f); }
    else {
      sponge.style.setProperty("--x", box.x + box.w * .5 + "px");
      sponge.style.setProperty("--y", box.y + box.h * (.48 + shows * .1) + "px");
      sponge.style.setProperty("--d", box.w * .28 + "px");
      sponge.classList.add("demo");
      const go = setInterval(() => {
        if(me !== life || clean || !sponge.classList.contains("demo")){ f.up = true; return clearInterval(go); }
        const r = sponge.getBoundingClientRect(), o = world.getBoundingClientRect(), X = r.x - o.x + r.width / 2, Y = r.y - o.y + r.height / 2;
        if(!tease() || Math.abs(X - box.x - box.w / 2) > box.w * .32){ f.up = true; return; } f.up = false;       /* on its way there it takes nothing */
        if(f.x == null){ f.x = (X - box.x) / box.w * GLYPH.w; f.y = (Y - box.y) / box.h * GLYPH.h; }
        wipe(X, Y, false, f);
      }, 40);
      setTimeout(() => { clearInterval(go); f.up = true; if(me === life && !clean) sponge.classList.remove("demo"); }, 2400);
    }
    waitForHim(9000);
  }
  function waitForHim(ms){
    clearTimeout(idle);
    const me = life; idle = setTimeout(() => { if(me === life && !clean && !document.hidden) show(); }, ms);
  }

  world.addEventListener("pointerdown", e => {
    if(e.target.closest("button") || !box) return;
    e.preventDefault();
    clearTimeout(idle); shows = 0;
    try { world.setPointerCapture(e.pointerId); } catch {}
    const f = { x: 0, y: 0, leads: !fingers.size };      /* the letter speaks for one hand, not both */
    if(clean){                               /* tickling a clean one */
      jiggle(spot.firstChild, app.reduced);
      V.reactIfQuiet("tickle");
    } else if(f.leads && fresh && met) voice.start(e.clientX, e.clientY);
    fingers.set(e.pointerId, f);
    scrub(e.clientX, e.clientY, true, f);
  });
  world.addEventListener("pointermove", e => {
    const f = fingers.get(e.pointerId);
    if(!f) return;
    if(!clean && f.leads && fresh && met) voice.move(e.clientX, e.clientY);
    scrub(e.clientX, e.clientY, false, f);
  });
  const up = e => {
    const f = fingers.get(e.pointerId); if(!f) return; f.up = true; fingers.delete(e.pointerId); if(fingers.size) return;
    if(voice) voice.stop();
    if(clean) rest(); else waitForHim(5000);
  };
  world.addEventListener("pointerup", up);
  world.addEventListener("pointercancel", up);
  duck.addEventListener("pointerdown", e => {
    e.preventDefault();
    jiggle(duck.firstElementChild, app.reduced);
    if(!quack()) V.reactIfQuiet("water");
  });

  /* he had just washed it: up it goes, wherever he is off to */
  function keep(){
    if(clean && spot.firstChild) dried.push({ ch, hue });
    world.querySelectorAll(".going").forEach(e => e.remove()); for(const d of dried) d.going = false;
  }
  let rt = 0;
  window.addEventListener("resize", () => {
    if(app.current !== "wash") return;
    clearTimeout(rt);
    rt = setTimeout(() => {
      if(app.current !== "wash" || seen === world.clientWidth + "x" + world.clientHeight) return;
      life++; keep(); next();
    }, 250);
  });

  /* the same bath, solid: see bath.js */
  const solid = bathroom(world, { foam: () => { if(!foam || !box) return null; drip(performance.now()); return { heap: foam, box, hue }; } });
  let down = () => {};

  return {
    enter(){
      life++; last = null; nth = 0; app.show("wash"); const times = app.wear("wash", world);
      if(dried.length >= pegs().length) dried = [];                   /* he went home while a full line was dancing: that one is done */
      hideDuck(false); if(!app.reduced && times % 2 === 1){ duckIn = 2 + (times >> 1) % 2; hideDuck(true); }
      next(); down(); down = real(app, "wash", world, solid);
    },
    freeze(){ still = true; V.hush(); for(const f of fingers.values()) f.up = true; fingers.clear(); clearTimeout(idle); },
    thaw(){ still = false; if(!clean) waitForHim(2600); },
    leave(){ down(); life++; keep(); letGo = null; still = false; fingers.clear(); clearTimeout(idle); voice && voice.stop(); spot.innerHTML = ""; box = foam = null; clean = false;
             world.querySelectorAll(".suds,.rain,.spray").forEach(e => e.remove()); }
  };
}
