/* Bath time: the letters have been in the mud.
 *
 * This replaced colouring in seventy small circles, which was a worksheet. The
 * finger movement was the right idea, since going over a letter teaches its
 * shape, but it asked for care he does not have yet. Scrubbing asks for
 * scribbling, which he is very good at. Any movement works, taps work too, and
 * wherever he rubs the letter comes up bright.
 *
 * Nothing here can be got wrong, and there is always another muddy one. The
 * clean ones are pegged on a line, so he can see what he has done, and when the
 * line is full they all dance and he starts it again.
 */
import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as L from "./learn.js";
import { friend, jiggle, picture, wordFor, HUES, GLYPH, lineOf, suitFor } from "./art.js";
import { tell } from "./tell.js";
import { real, stageNow } from "./stage.js";
import { bathroom } from "./bath.js";
import { funny, play } from "./silly.js";

const CLEAN_AT = 0.72;       /* the shower does the corners */

export function makeWash(app){
  const world = app.$("#wash");
  const spot   = world.querySelector(".spot");
  const sponge = world.querySelector(".sponge");
  const duck   = world.querySelector(".duck");
  const shower = world.querySelector(".shower");

  let life = 0, ch = null, says = null, called = [], last = null, clean = false, box = null;
  let cv = null, g = null, k = 1, pts = [], left = 0;
  let voice = null, idle = 0, sudsAt = 0, hue = 0, turns = 0, shows = 0, seen = "";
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
      const p = peg(i), b = document.createElement("button");
      b.type = "button"; b.className = "pegged";
      b.setAttribute("aria-label", "Letter " + d.ch);
      b.style.cssText = `width:${p.w}px;height:${p.w * 1.3}px;left:${p.x - p.w / 2}px;top:${p.y - p.w * .65}px;animation-delay:${-i * .7}s`;
      b.innerHTML = friend(d.ch, d.hue);
      b.addEventListener("pointerdown", e => {
        e.preventDefault(); e.stopPropagation();
        jiggle(b.firstChild, app.reduced); S.drop();
        V.label(d.ch);
      });
      line.appendChild(b);
    });
  }

  function next(){
    const me = life;
    clean = false; fingers.clear(); shows = 0;
    spot.getAnimations().forEach(a => a.cancel());       /* or a letter cut off mid-exit stays off the screen */
    /* There is always a peg free for this one: turned upright, the line has room for fewer.
       And it is one that isn't up there yet, if he has enough letters for that. */
    const room = pegs().length - 1; if(dried.length > room) dried = dried.slice(-room);
    const up = dried.map(d => L.big(d.ch)), dirty = app.state.set.filter(c => !up.includes(L.big(c)));
    ch = L.pick(app.state.hist, dirty.length ? dirty : app.state.set, app.state.round, last) || app.state.set[0];
    last = ch; hue = HUES[(turns++ * 5 + 1) % HUES.length];

    const W = world.clientWidth, H = world.clientHeight;
    seen = W + "x" + H;
    const w = Math.min(W * .84, H * .7 / 1.3, 460), h = w * 1.3;
    box = { x: (W - w) / 2, y: H * .9 - h, w, h };
    spot.className = "spot";
    spot.style.cssText = `left:${box.x}px;top:${box.y}px;width:${w}px;height:${h}px`;
    spot.innerHTML = friend(ch, hue, suitFor(ch)) + "<canvas></canvas>";
    spot.firstChild.classList.add("asleep");
    cv = spot.querySelector("canvas"); g = cv.getContext("2d");
    mud();
    drawLine();
    if(!app.reduced) spot.animate(
      [{ transform: `translateX(${-W}px) rotate(-14deg)` }, { transform: "translateX(0) rotate(4deg)", offset: .8 }, { transform: "none" }],
      { duration: 750, easing: "ease-out" });

    const sound = L.bySound(app.state, ch);              /* its sound too, once he is on to sounds */
    says = V.letterClip(ch); called = V.called(ch, sound);
    voice = V.dragVoice(says, 520, 1500);
    /* it slides in, and then she says who it is: not to the half of it that has arrived */
    const uh = app.state.round % 3 === 0 ? V.has("react-uhoh") : null, in_ = uh || app.reduced ? 0 : 480;
    if(in_) V.keep(in_ + 100);
    V.wait(in_).then(() => V.next(() => me === life && !clean, uh, ...called));
    rest();
    clearTimeout(idle);
    idle = setTimeout(() => { if(me === life && !clean) show(); }, 2600);
  }

  /* Mud in the shape of the letter, so it is a letter under there and not a
     lump. Drawn with the same numbers as friend() so the two line up. */
  function mud(){
    rubbed++;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(box.w * dpr); cv.height = Math.round(box.h * dpr);
    k = cv.width / GLYPH.w;
    g.setTransform(k, 0, 0, k, 0, 0);
    const font = `800 ${GLYPH.size}px "Baloo 2",ui-rounded,sans-serif`;
    g.font = font; g.textAlign = "center"; g.lineJoin = "round";
    g.fillStyle = g.strokeStyle = "#80552f";
    g.lineWidth = 6;      /* any fatter and the hole in the A closes up */
    g.strokeText(ch, GLYPH.x, lineOf(ch)); g.fillText(ch, GLYPH.x, lineOf(ch));
    g.globalCompositeOperation = "source-atop";
    for(let i = 0; i < 46; i++){
      g.fillStyle = ["rgba(94,60,30,.55)", "rgba(158,112,68,.5)", "rgba(70,44,22,.35)"][i % 3];
      g.beginPath();
      g.ellipse(Math.random() * 100, 40 + Math.random() * 82, 3 + Math.random() * 8, 2 + Math.random() * 6, Math.random() * 3, 0, 6.3);
      g.fill();
    }
    g.globalCompositeOperation = "source-over";

    /* which spots count: a grid over the letter itself, not over the splashes */
    const o = document.createElement("canvas"); o.width = GLYPH.w; o.height = GLYPH.h;
    const q = o.getContext("2d", { willReadFrequently: true });
    q.font = font; q.textAlign = "center"; q.fillText(ch, GLYPH.x, lineOf(ch));
    const d = q.getImageData(0, 0, GLYPH.w, GLYPH.h).data;
    pts = [];
    for(let y = 2; y < GLYPH.h; y += 5) for(let x = 2; x < GLYPH.w; x += 5)
      if(d[(y * GLYPH.w + x) * 4 + 3] > 120) pts.push({ x, y, on: true });
    left = pts.length;
  }

  function rub(x, y, r){
    rubbed++;
    g.globalCompositeOperation = "destination-out";
    g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
    for(const p of pts) if(p.on && Math.hypot(p.x - x, p.y - y) < r){ p.on = false; left--; }
  }

  function scrub(cx, cy, tap, last){
    const f = world.getBoundingClientRect();
    const X = cx - f.left, Y = cy - f.top;
    sponge.classList.remove("demo");
    sponge.style.transform = `translate(${X}px,${Y}px) translate(-50%,-50%) rotate(${(X + Y) % 30 - 15}deg)`;
    look(X, Y);
    const now = performance.now();
    if(tap || now - sudsAt > 70){ sudsAt = now; suds(X, Y); S.scrub(); }
    if(clean) return;

    const x = (X - box.x) / box.w * GLYPH.w, y = (Y - box.y) / box.h * GLYPH.h;
    const r = tap ? 17 : 13;
    if(tap){ rub(x, y, r); }
    else {
      const steps = Math.max(1, Math.ceil(Math.hypot(x - last.x, y - last.y) / 6));
      for(let i = 1; i <= steps; i++) rub(last.x + (x - last.x) * i / steps, last.y + (y - last.y) * i / steps, r);
    }
    last.x = x; last.y = y;
    const share = 1 - left / Math.max(1, pts.length);
    if(share > .35) spot.firstChild.classList.remove("asleep");
    if(share >= CLEAN_AT) shine();
  }

  function look(X, Y){
    if(!box) return;
    const dx = X - box.x - box.w / 2, dy = Y - box.y - box.h * .3, d = Math.max(1, Math.hypot(dx, dy));
    for(const p of spot.querySelectorAll(".pupil"))
      p.setAttribute("transform", `translate(${(dx / d * 4).toFixed(1)} ${(dy / d * 4).toFixed(1)})`);
  }

  function bit(cls, css, ms){
    const b = document.createElement("i");
    b.className = cls; b.style.cssText = css;
    world.appendChild(b);
    setTimeout(() => b.remove(), ms);
  }
  function suds(X, Y){
    if(app.reduced) return;
    for(let i = 0; i < 2; i++){
      const s = 14 + Math.random() * 26;
      bit("suds", `width:${s}px;height:${s}px;left:${X + (Math.random() - .5) * 70 - s / 2}px;top:${Y + (Math.random() - .5) * 60 - s / 2}px`, 1000);
    }
  }

  /* Clean. The shower rinses off whatever he missed and it dances. */
  async function shine(){
    const me = life;
    clean = true;
    voice && voice.stop();
    clearTimeout(idle);
    const f = spot.firstChild;
    f.classList.remove("asleep");
    spot.classList.add("clean");
    shower.classList.add("on");
    S.splash(); S.sparkle();
    rest();
    const under = shower.getBoundingClientRect().height * .8;       /* an SVG has no offsetHeight */
    if(!app.reduced) for(let i = 0; i < 26; i++)
      bit("rain", `left:${box.x + Math.random() * box.w}px;top:${under}px;animation-delay:${Math.random() * .5}s`, 1500);
    setTimeout(() => shower.classList.remove("on"), 1000);
    const show = () => { if(me === life && !spot.querySelector(".pic")) spot.insertAdjacentHTML("beforeend", picture(wordFor(ch))); };
    if(!app.state.sayWord) show();                       /* and otherwise on the word itself */

    const c = app.state.hist[ch] || (app.state.hist[ch] = L.blank());
    c.seen = (c.seen | 0) + 1; c.last = app.state.round; L.played(app.state);
    app.state.round++;
    app.save();

    const his = (app.state.name || "").trim().toUpperCase()[0] === L.big(ch);
    /* no question is waiting here, so there is time for the sound as well */
    const extra = his ? V.named("your") : app.state.round % 3 === 1 ? V.named("look") : null;
    /* it was saying its name as he rubbed: it gets to the end of that first */
    const heard = V.done().then(() => me === life && tell(f, ch, { word: app.state.sayWord, here: () => me === life, onWord: () => { if(!suitFor(ch)) show(); } }))
      .then(whole => whole && extra && V.next(() => me === life, extra));
    await Promise.all([heard, V.wait(3600)]);
    if(me !== life) return;
    await play(f, funny(), app.reduced);
    if(me !== life) return;
    await hang(me);
    if(me !== life) return;
    if(dried.length >= pegs().length){ await full(me); if(me === life) app.roundOver("wash"); return; }
    next();
  }

  /* up it goes, on to the line */
  async function hang(me){
    const p = peg(dried.length), k = p.w / box.w;
    const dx = p.x - box.x - box.w / 2, dy = p.y - box.y - box.h / 2;
    const pic = spot.querySelector(".pic"); if(pic) pic.remove();
    if(!app.reduced){
      S.drop();
      await spot.animate([
        { transform: "none" }, { transform: "scale(1.06,.9)", offset: .2 },
        { transform: `translate(${dx}px,${dy}px) scale(${k})` }
      ], { duration: 750, easing: "ease-in-out", fill: "forwards" }).finished.catch(() => {});
      if(me !== life) return;
    }
    dried.push({ ch, hue });
    spot.innerHTML = "";
    drawLine();
    S.clunk();
  }

  /* a full line: they all dance, and that was a round of it */
  async function full(me){
    S.sparkle();
    const all = [...line.querySelectorAll(".pegged")];
    all.forEach((b, i) => { for(const t of [0, 620]) setTimeout(() => { if(me === life) jiggle(b.firstChild, app.reduced); }, t + i * 110); });
    await V.wait(1900);
    if(me !== life) return;
    if(!app.reduced) await Promise.all(all.map((b, i) => b.animate(
      [{ translate: "0 0" }, { translate: "0 14px", offset: .25 }, { translate: "0 -160%" }],
      { duration: 550, delay: i * 80, easing: "ease-in", fill: "forwards" }).finished.catch(() => {})));
    if(me === life) dried = [];
  }

  /* the sponge waits in the corner, and shows him what it is for if he waits */
  function rest(){
    sponge.classList.remove("demo");
    sponge.style.transform = `translate(${world.clientWidth * .84}px,${world.clientHeight * .9}px) translate(-50%,-50%)`;
  }
  function show(){
    if(!app.reduced){
      sponge.style.setProperty("--x", box.x + box.w * .5 + "px");
      sponge.style.setProperty("--y", box.y + box.h * .62 + "px");
      sponge.style.setProperty("--d", box.w * .28 + "px");
      sponge.classList.add("demo");
    }
    if(++shows > 3) return;            /* nobody there: wait quietly */
    const me = life;
    idle = setTimeout(() => { if(me === life && !clean){ V.next(() => me === life && !clean, ...called); show(); } }, 9000);
  }

  world.addEventListener("pointerdown", e => {
    if(e.target.closest("button") || !box) return;
    e.preventDefault();
    clearTimeout(idle); shows = 0;
    try { world.setPointerCapture(e.pointerId); } catch {}
    const f = { x: 0, y: 0 };
    if(clean){                               /* tickling a clean one */
      jiggle(spot.firstChild, app.reduced);
      V.reactIfQuiet("tickle");
    } else if(!fingers.size) voice.start(e.clientX, e.clientY);
    f.leads = !fingers.size;                 /* the letter speaks for one hand, not both */
    fingers.set(e.pointerId, f);
    scrub(e.clientX, e.clientY, true, f);
  });
  world.addEventListener("pointermove", e => {
    const f = fingers.get(e.pointerId);
    if(!f) return;
    if(!clean && f.leads) voice.move(e.clientX, e.clientY);
    scrub(e.clientX, e.clientY, false, f);
  });
  const waitForHim = ms => {
    clearTimeout(idle);
    const me = life; idle = setTimeout(() => { if(me === life && !clean) show(); }, ms);
  };
  const up = e => {
    if(!fingers.delete(e.pointerId) || fingers.size) return;
    if(voice) voice.stop();
    if(clean) rest(); else waitForHim(5000);
  };
  world.addEventListener("pointerup", up);
  world.addEventListener("pointercancel", up);
  duck.addEventListener("pointerdown", e => {
    e.preventDefault();
    jiggle(duck.firstElementChild, app.reduced);
    /* her quack, if she is not in the middle of telling him something. Tapped again
       while it is still quacking, it squeaks */
    const quack = V.has("touch-duck");
    if(quack && !V.talking()) V.blurt(quack); else { S.squeak(); V.reactIfQuiet("water"); }
  });

  let rt = 0;
  window.addEventListener("resize", () => {
    if(app.current !== "wash") return;
    clearTimeout(rt);
    rt = setTimeout(() => {
      if(app.current !== "wash" || seen === world.clientWidth + "x" + world.clientHeight) return;
      life++; if(clean && spot.firstChild) dried.push({ ch, hue });          /* he had just washed it: up it goes */
      next();
    }, 250);
  });

  /* the same bath, solid: see bath.js. The mud is this very canvas */
  let rubbed = 0, sent = -1, seenCv = null, skin = null;
  const solid = bathroom(world, { mud(c){ if(c !== seenCv || sent !== rubbed){ seenCv = c; sent = rubbed; skin = stageNow().mudFrom(c); } return skin; } });
  let down = () => {};

  return {
    enter(){ life++; last = null; app.show("wash"); app.wear("wash", world);
             if(dried.length >= pegs().length) dried = [];                   /* he went home while a full line was dancing: that one is done */
             next(); down(); down = real(app, "wash", world, solid); },
    freeze(){ V.hush(); fingers.clear(); clearTimeout(idle); },
    thaw(){ if(!clean) waitForHim(2600); },
    leave(){ down(); life++; fingers.clear(); clearTimeout(idle); voice && voice.stop(); spot.innerHTML = ""; box = null;
             world.querySelectorAll(".suds,.rain").forEach(e => e.remove()); }
  };
}
